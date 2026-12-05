"""
MongoDB Atlas Persistence, Permanent Master Admin Seeding & Audit Logging
for Hum2Tune Studio FYP Project.
"""

import os
import uuid
from datetime import datetime, timezone
from typing import Any
from dotenv import load_dotenv
from pymongo import MongoClient, DESCENDING, ASCENDING

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
load_dotenv(os.path.join(BASE_DIR, ".env"))

MASTER_ADMIN_EMAIL = "kiransumit2232@gmail.com"


def _utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


class MongoDatabase:
    """Manages MongoDB collections: users, activity_logs, and generations."""

    def __init__(self, mongo_url: str | None = None):
        self.mongo_url = mongo_url or os.getenv("MONGO_URL")
        if not self.mongo_url:
            raise RuntimeError("MONGO_URL environment variable is not configured.")

        self.client = MongoClient(self.mongo_url, serverSelectionTimeoutMS=8000)
        self.db = self.client.get_default_database()
        if self.db is None:
            self.db = self.client["axiora"]

        self.users = self.db["users"]
        self.activity_logs = self.db["activity_logs"]
        self.generations = self.db["generations"]

        self._ensure_indexes()
        self.ensure_master_admin()

    def _ensure_indexes(self):
        """Create indexes for fast queries without failing if already present."""
        try:
            self.users.create_index([("email", ASCENDING)], unique=True)
            self.users.create_index([("clerk_id", ASCENDING)])
            self.activity_logs.create_index([("timestamp", DESCENDING)])
            self.activity_logs.create_index([("actor_email", ASCENDING)])
            self.activity_logs.create_index([("action", ASCENDING)])
            self.generations.create_index([("created_at", DESCENDING)])
            self.generations.create_index([("user_email", ASCENDING)])
        except Exception:
            pass

    def ensure_master_admin(self) -> dict:
        """
        Permanently ensure Master Admin exists in MongoDB and cannot be stripped
        of master_admin privileges.
        """
        now = _utc_now_iso()
        self.users.update_one(
            {"email": MASTER_ADMIN_EMAIL},
            {
                "$set": {
                    "email": MASTER_ADMIN_EMAIL,
                    "role": "master_admin",
                    "is_master": True,
                    "is_active": True,
                },
                "$setOnInsert": {
                    "clerk_id": "",
                    "full_name": "Master Admin",
                    "avatar_url": "",
                    "created_at": now,
                    "last_login_at": now,
                    "total_generations": 0,
                },
            },
            upsert=True,
        )
        doc = self.users.find_one({"email": MASTER_ADMIN_EMAIL}, {"_id": 0})
        return doc or {}

    def get_user_by_clerk_id(self, clerk_id: str) -> dict | None:
        if not clerk_id:
            return None
        return self.users.find_one({"clerk_id": clerk_id}, {"_id": 0})

    def get_user_by_email(self, email: str) -> dict | None:
        if not email:
            return None
        return self.users.find_one({"email": email.strip().lower()}, {"_id": 0})

    def upsert_authenticated_user(
        self,
        clerk_id: str,
        email: str,
        full_name: str = "",
        avatar_url: str = "",
    ) -> dict:
        """Sync Clerk user with MongoDB and enforce Master Admin permanence."""
        norm_email = email.strip().lower()
        now = _utc_now_iso()
        is_master = norm_email == MASTER_ADMIN_EMAIL

        existing = self.users.find_one({"email": norm_email}, {"_id": 0})
        if existing:
            update_fields: dict[str, Any] = {
                "clerk_id": clerk_id or existing.get("clerk_id", ""),
                "last_login_at": now,
            }
            if full_name:
                update_fields["full_name"] = full_name
            if avatar_url:
                update_fields["avatar_url"] = avatar_url
            if is_master:
                update_fields["role"] = "master_admin"
                update_fields["is_master"] = True
                update_fields["is_active"] = True

            self.users.update_one({"email": norm_email}, {"$set": update_fields})
            return self.users.find_one({"email": norm_email}, {"_id": 0})

        new_doc = {
            "clerk_id": clerk_id,
            "email": norm_email,
            "full_name": full_name or norm_email.split("@")[0],
            "avatar_url": avatar_url,
            "role": "master_admin" if is_master else "user",
            "is_master": is_master,
            "is_active": True,
            "created_at": now,
            "last_login_at": now,
            "total_generations": 0,
        }
        self.users.insert_one(new_doc)
        return self.users.find_one({"email": norm_email}, {"_id": 0})

    def list_all_users(self) -> list[dict]:
        """Return all users sorted with Master Admin first, then Admins, then Users."""
        users = list(self.users.find({}, {"_id": 0}))
        role_rank = {"master_admin": 0, "admin": 1, "user": 2}
        users.sort(key=lambda u: (role_rank.get(u.get("role", "user"), 3), u.get("email", "")))
        return users

    def update_user_role(
        self,
        target_email: str,
        new_role: str,
        actor_email: str,
        actor_role: str,
    ) -> dict:
        """
        Update a user's role ('admin' or 'user').
        Master Admin (kiransumit2232@gmail.com) is permanent and protected from all changes.
        """
        norm_target = target_email.strip().lower()
        if new_role not in ("admin", "user"):
            raise ValueError("Invalid role. Must be 'admin' or 'user'.")

        if norm_target == MASTER_ADMIN_EMAIL:
            raise PermissionError("Master Admin is permanent and cannot be modified or demoted by anyone.")

        target_user = self.get_user_by_email(norm_target)
        if not target_user:
            raise LookupError(f"User '{norm_target}' not found.")

        if target_user.get("is_master") or target_user.get("role") == "master_admin":
            raise PermissionError("Master Admin privileges cannot be modified.")

        # Regular admins can promote users to admin; only Master Admin can demote another admin
        if new_role == "user" and target_user.get("role") == "admin" and actor_role != "master_admin":
            raise PermissionError("Only the Master Admin can revoke another Admin's privileges.")

        self.users.update_one({"email": norm_target}, {"$set": {"role": new_role}})
        return self.get_user_by_email(norm_target) or {}

    def delete_user_by_email(
        self,
        target_email: str,
        actor_email: str,
        actor_role: str,
    ) -> bool:
        """
        Delete a user account. Master Admin (kiransumit2232@gmail.com) can NEVER be deleted.
        """
        norm_target = target_email.strip().lower()
        if norm_target == MASTER_ADMIN_EMAIL:
            raise PermissionError("Master Admin is permanent and cannot be deleted by anyone.")

        if norm_target == actor_email.strip().lower():
            raise PermissionError("You cannot delete your own active account.")

        target_user = self.get_user_by_email(norm_target)
        if not target_user:
            raise LookupError(f"User '{norm_target}' not found.")

        if target_user.get("is_master") or target_user.get("role") == "master_admin":
            raise PermissionError("Master Admin cannot be deleted.")

        if target_user.get("role") == "admin" and actor_role != "master_admin":
            raise PermissionError("Only the Master Admin can delete an Admin account.")

        res = self.users.delete_one({"email": norm_target})
        return res.deleted_count > 0

    def log_activity(
        self,
        action: str,
        actor_email: str,
        actor_role: str,
        target: str = "",
        details: dict | None = None,
        status: str = "SUCCESS",
        ip_address: str = "",
    ) -> dict:
        """Write an immutable audit/activity log entry into MongoDB."""
        entry = {
            "log_id": str(uuid.uuid4())[:12],
            "timestamp": _utc_now_iso(),
            "action": action,
            "actor_email": actor_email,
            "actor_role": actor_role,
            "target": target,
            "details": details or {},
            "status": status,
            "ip_address": ip_address,
        }
        self.activity_logs.insert_one(dict(entry))
        return entry

    def get_activity_logs(
        self,
        limit: int = 100,
        action_filter: str | None = None,
        email_filter: str | None = None,
    ) -> list[dict]:
        """Query activity logs sorted newest first."""
        query: dict[str, Any] = {}
        if action_filter and action_filter != "ALL":
            if action_filter == "AUTH":
                query["action"] = {"$regex": "^AUTH_"}
            elif action_filter == "ROLE":
                query["action"] = {"$regex": "ADMIN|USER"}
            else:
                query["action"] = {"$regex": action_filter, "$options": "i"}

        if email_filter and email_filter.strip():
            query["actor_email"] = {"$regex": email_filter.strip(), "$options": "i"}

        return list(
            self.activity_logs.find(query, {"_id": 0})
            .sort("timestamp", DESCENDING)
            .limit(max(1, min(limit, 500)))
        )

    def record_generation(
        self,
        session_id: str,
        user_email: str,
        clerk_id: str,
        filename: str,
        pitch_model: str,
        instrument: str,
        chord_instrument: str,
        drum_style: str,
        emotion_mood: str,
        key_name: str,
        num_notes: int,
        rag_genre: str,
        audio_url: str = "",
        midi_url: str = "",
        multitrack_midi_url: str = "",
    ) -> dict:
        """Persist generated song metadata + file URLs and increment user's generation count."""
        doc = {
            "session_id": session_id,
            "user_email": user_email.strip().lower(),
            "clerk_id": clerk_id,
            "filename": filename,
            "pitch_model": pitch_model,
            "instrument": instrument,
            "chord_instrument": chord_instrument,
            "drum_style": drum_style,
            "emotion_mood": emotion_mood,
            "key_name": key_name,
            "num_notes": num_notes,
            "rag_genre": rag_genre,
            "audio_url": audio_url,
            "midi_url": midi_url,
            "multitrack_midi_url": multitrack_midi_url,
            "created_at": _utc_now_iso(),
        }
        self.generations.insert_one(dict(doc))
        self.users.update_one(
            {"email": user_email.strip().lower()},
            {"$inc": {"total_generations": 1}},
        )
        return doc

    def update_generation_remix(
        self,
        session_id: str,
        audio_url: str,
        instrument: str,
        chord_instrument: str,
        drum_style: str,
    ) -> None:
        """Update generation record in MongoDB when a user remixes a saved track."""
        self.generations.update_one(
            {"session_id": session_id},
            {
                "$set": {
                    "audio_url": audio_url,
                    "instrument": instrument,
                    "chord_instrument": chord_instrument,
                    "drum_style": drum_style,
                    "updated_at": _utc_now_iso(),
                }
            },
        )

    def get_generations(self, user_email: str | None = None, limit: int = 50) -> list[dict]:
        query = {"user_email": user_email.strip().lower()} if user_email else {}
        return list(
            self.generations.find(query, {"_id": 0})
            .sort("created_at", DESCENDING)
            .limit(max(1, min(limit, 200)))
        )

    def get_admin_overview(self) -> dict:
        """Compute high-level KPI statistics for the Admin Console."""
        total_users = self.users.count_documents({})
        total_admins = self.users.count_documents({"role": {"$in": ["admin", "master_admin"]}})
        total_generations = self.generations.count_documents({})
        total_logs = self.activity_logs.count_documents({})
        return {
            "total_users": total_users,
            "total_admins": total_admins,
            "total_generations": total_generations,
            "total_logs": total_logs,
            "master_admin_email": MASTER_ADMIN_EMAIL,
        }


_db_instance: MongoDatabase | None = None


def get_db() -> MongoDatabase:
    """Lazy singleton accessor for MongoDatabase."""
    global _db_instance
    if _db_instance is None:
        _db_instance = MongoDatabase()
    return _db_instance
