"""
Clerk Authentication & Role-Based Access Control (RBAC) for Hum2Tune Studio.

Verifies Clerk session JWTs using Clerk's JWKS endpoint, resolves user identity
from Clerk Backend API / MongoDB, and enforces Role-Based Access Control:
  - master_admin (permanent: kiransumit2232@gmail.com)
  - admin (studio access + admin console & logs + promote users)
  - user (full music studio access)
"""

import base64
import os
from typing import Any
import httpx
import jwt
from jwt import PyJWKClient
from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from dotenv import load_dotenv

from src.database import get_db, MASTER_ADMIN_EMAIL

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
load_dotenv(os.path.join(BASE_DIR, ".env"))

security_scheme = HTTPBearer(auto_error=False)


def get_clerk_publishable_key() -> str:
    return os.getenv("CLERK_PUBLISHABLE_KEY", "").strip()


def get_clerk_secret_key() -> str:
    return os.getenv("CLERK_SECRET_KEY", "").strip()


def get_clerk_domain() -> str:
    """Extract Clerk Frontend API domain from CLERK_PUBLISHABLE_KEY."""
    pk = get_clerk_publishable_key()
    if not pk or "_" not in pk:
        return ""
    encoded = pk.split("_")[-1]
    encoded += "=" * (-len(encoded) % 4)
    try:
        return base64.b64decode(encoded).decode("utf-8").rstrip("$")
    except Exception:
        return ""


_jwk_client: PyJWKClient | None = None


def _get_jwk_client() -> PyJWKClient:
    global _jwk_client
    if _jwk_client is None:
        domain = get_clerk_domain()
        if not domain:
            raise RuntimeError("Invalid or missing CLERK_PUBLISHABLE_KEY.")
        jwks_url = f"https://{domain}/.well-known/jwks.json"
        _jwk_client = PyJWKClient(jwks_url, cache_keys=True)
    return _jwk_client


def verify_clerk_token(token: str) -> dict[str, Any]:
    """Verify Clerk RS256 session JWT against Clerk JWKS."""
    jwk_client = _get_jwk_client()
    signing_key = jwk_client.get_signing_key_from_jwt(token)
    payload = jwt.decode(
        token,
        signing_key.key,
        algorithms=["RS256"],
        options={"verify_aud": False},
        leeway=30,
    )
    return payload


def fetch_clerk_user_profile(clerk_user_id: str) -> tuple[str, str, str]:
    """
    Fetch verified primary email, full name, and avatar from Clerk Backend API.
    Returns (email, full_name, avatar_url).
    """
    secret = get_clerk_secret_key()
    if not secret:
        raise RuntimeError("CLERK_SECRET_KEY is not configured.")

    resp = httpx.get(
        f"https://api.clerk.com/v1/users/{clerk_user_id}",
        headers={"Authorization": f"Bearer {secret}"},
        timeout=8.0,
    )
    if resp.status_code != 200:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Unable to verify user identity with Clerk.",
        )

    data = resp.json()
    primary_id = data.get("primary_email_address_id")
    email = ""
    for addr in data.get("email_addresses", []):
        if addr.get("id") == primary_id:
            email = addr.get("email_address", "")
            break
    if not email and data.get("email_addresses"):
        email = data["email_addresses"][0].get("email_address", "")

    first = data.get("first_name") or ""
    last = data.get("last_name") or ""
    full_name = f"{first} {last}".strip() or data.get("username") or email.split("@")[0]
    avatar_url = data.get("image_url") or ""
    return email.strip().lower(), full_name, avatar_url


async def get_current_user(
    request: Request,
    credentials: HTTPAuthorizationCredentials | None = Depends(security_scheme),
) -> dict[str, Any]:
    """FastAPI dependency that validates Clerk session JWT and syncs user in MongoDB."""
    if not credentials or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required. Please sign in with Clerk.",
        )

    token = credentials.credentials
    try:
        claims = verify_clerk_token(token)
    except jwt.ExpiredSignatureError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session expired. Please sign in again.",
        )
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Invalid authentication token: {str(exc)}",
        )

    clerk_id = claims.get("sub", "")
    if not clerk_id:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Missing user subject in token.")

    db = get_db()
    email = (claims.get("email") or "").strip().lower()
    full_name = claims.get("name") or ""
    avatar_url = claims.get("picture") or ""

    # Check local MongoDB cache by clerk_id before calling Clerk API
    if not email:
        cached = db.get_user_by_clerk_id(clerk_id)
        if cached and cached.get("email"):
            email = cached["email"]
            full_name = full_name or cached.get("full_name", "")
            avatar_url = avatar_url or cached.get("avatar_url", "")
        else:
            email, full_name, avatar_url = fetch_clerk_user_profile(clerk_id)

    if not email:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Authenticated user has no email.")

    user_doc = db.upsert_authenticated_user(
        clerk_id=clerk_id,
        email=email,
        full_name=full_name,
        avatar_url=avatar_url,
    )

    if not user_doc.get("is_active", True) and user_doc.get("email") != MASTER_ADMIN_EMAIL:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your account has been suspended by an administrator.",
        )

    return user_doc


async def require_admin(
    request: Request,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    """Enforce Admin or Master Admin role for administrative endpoints."""
    role = current_user.get("role", "user")
    if role not in ("master_admin", "admin"):
        db = get_db()
        db.log_activity(
            action="ACCESS_DENIED",
            actor_email=current_user.get("email", "unknown"),
            actor_role=role,
            target=str(request.url.path),
            details={"reason": "Non-admin attempted admin access"},
            status="DENIED",
            ip_address=request.client.host if request.client else "",
        )
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin or Master Admin privileges required.",
        )
    return current_user
