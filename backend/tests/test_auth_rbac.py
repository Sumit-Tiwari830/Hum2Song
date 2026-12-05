"""
Unit & Integration Tests for Clerk Auth, Role-Based Access Control (RBAC),
Permanent Master Admin Protection (kiransumit2232@gmail.com), and Audit Logs.
"""

import os
import sys
import unittest
from fastapi.testclient import TestClient

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from main import app
from src.auth import get_current_user
from src.database import get_db, MASTER_ADMIN_EMAIL


class TestAuthRBACAndMasterAdmin(unittest.TestCase):

    def setUp(self):
        self.client = TestClient(app)
        self.db = get_db()
        self.db.ensure_master_admin()
        self.temp_user_email = "rbac_temp_tester@example.com"
        self.db.upsert_authenticated_user(
            clerk_id="clerk_temp_tester",
            email=self.temp_user_email,
            full_name="RBAC Temp Tester",
        )

    def tearDown(self):
        app.dependency_overrides.clear()
        self.db.users.delete_one({"email": self.temp_user_email})
        self.db.activity_logs.delete_many({"actor_email": {"$in": [self.temp_user_email, "admin_tester@example.com"]}})
        self.db.activity_logs.delete_many({"target": self.temp_user_email})

    def test_public_auth_config_and_unauthenticated_rejection(self):
        cfg = self.client.get("/api/auth/config")
        self.assertEqual(cfg.status_code, 200)
        self.assertEqual(cfg.json()["master_admin_email"], MASTER_ADMIN_EMAIL)
        self.assertTrue(cfg.json()["clerk_publishable_key"].startswith("pk_"))

        # Unauthenticated calls must be rejected with 401
        self.assertEqual(self.client.get("/api/auth/me").status_code, 401)
        self.assertEqual(self.client.get("/api/admin/logs").status_code, 401)
        self.assertEqual(self.client.get("/api/admin/users").status_code, 401)

    def test_standard_user_blocked_from_admin_routes(self):
        app.dependency_overrides[get_current_user] = lambda: {
            "clerk_id": "clerk_temp_tester",
            "email": self.temp_user_email,
            "full_name": "RBAC Temp Tester",
            "role": "user",
            "is_master": False,
            "is_active": True,
        }

        me = self.client.get("/api/auth/me")
        self.assertEqual(me.status_code, 200)
        self.assertFalse(me.json()["is_admin"])

        # User cannot access admin endpoints
        self.assertEqual(self.client.get("/api/admin/logs").status_code, 403)
        self.assertEqual(self.client.get("/api/admin/users").status_code, 403)
        self.assertEqual(
            self.client.post("/api/admin/users/role", json={"email": self.temp_user_email, "role": "admin"}).status_code,
            403,
        )

    def test_master_admin_cannot_be_deleted_or_demoted_by_anyone(self):
        # Simulate another regular admin trying to delete or demote Master Admin
        app.dependency_overrides[get_current_user] = lambda: {
            "clerk_id": "clerk_admin_tester",
            "email": "admin_tester@example.com",
            "full_name": "Regular Admin",
            "role": "admin",
            "is_master": False,
            "is_active": True,
        }

        del_resp = self.client.delete(f"/api/admin/users/{MASTER_ADMIN_EMAIL}")
        self.assertEqual(del_resp.status_code, 403)

        demote_resp = self.client.post(
            "/api/admin/users/role",
            json={"email": MASTER_ADMIN_EMAIL, "role": "user"},
        )
        self.assertEqual(demote_resp.status_code, 403)

        # Verify Master Admin remains intact in MongoDB
        master_doc = self.db.get_user_by_email(MASTER_ADMIN_EMAIL)
        self.assertIsNotNone(master_doc)
        self.assertEqual(master_doc["role"], "master_admin")
        self.assertTrue(master_doc["is_master"])

    def test_admin_can_promote_user_and_view_logs(self):
        # Regular admin promotes standard user -> admin
        app.dependency_overrides[get_current_user] = lambda: {
            "clerk_id": "clerk_admin_tester",
            "email": "admin_tester@example.com",
            "full_name": "Regular Admin",
            "role": "admin",
            "is_master": False,
            "is_active": True,
        }

        prom_resp = self.client.post(
            "/api/admin/users/role",
            json={"email": self.temp_user_email, "role": "admin"},
        )
        self.assertEqual(prom_resp.status_code, 200)
        self.assertEqual(prom_resp.json()["user"]["role"], "admin")

        # Master Admin can revoke back to user
        app.dependency_overrides[get_current_user] = lambda: self.db.get_user_by_email(MASTER_ADMIN_EMAIL)
        rev_resp = self.client.post(
            "/api/admin/users/role",
            json={"email": self.temp_user_email, "role": "user"},
        )
        self.assertEqual(rev_resp.status_code, 200)
        self.assertEqual(rev_resp.json()["user"]["role"], "user")

        # Admin / Master Admin can view overview & audit logs
        ov = self.client.get("/api/admin/overview")
        self.assertEqual(ov.status_code, 200)
        self.assertGreaterEqual(ov.json()["total_users"], 1)

        logs_resp = self.client.get("/api/admin/logs?limit=20")
        self.assertEqual(logs_resp.status_code, 200)
        self.assertGreater(len(logs_resp.json()["logs"]), 0)


if __name__ == "__main__":
    unittest.main()
