"""
Unit & Integration Tests for On-Demand Model Comparison & Benchmark Report APIs.
"""

import os
import sys
import unittest
import numpy as np
import soundfile as sf
from fastapi.testclient import TestClient

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from main import app
from src.auth import get_current_user


class TestReportAPI(unittest.TestCase):

    def setUp(self):
        app.dependency_overrides[get_current_user] = lambda: {
            "clerk_id": "test_clerk_user",
            "email": "testuser@example.com",
            "full_name": "Test User",
            "role": "user",
            "is_master": False,
            "is_active": True,
        }
        self.client = TestClient(app)
        self.test_wav = os.path.join(os.path.dirname(__file__), "temp_report_hum.wav")

        sr = 22050
        t = np.linspace(0, 0.5, int(sr * 0.5), endpoint=False)
        audio = np.concatenate([
            0.6 * np.sin(2 * np.pi * 440.0 * t),
            np.zeros(int(sr * 0.08)),
            0.6 * np.sin(2 * np.pi * 523.25 * t),
        ]).astype(np.float32)
        sf.write(self.test_wav, audio, sr)

    def tearDown(self):
        app.dependency_overrides.clear()
        if os.path.exists(self.test_wav):
            os.remove(self.test_wav)

    def test_benchmark_and_chart_endpoints(self):
        resp = self.client.get("/api/report/benchmark")
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertTrue(data["available"])
        self.assertGreaterEqual(len(data["summary"]), 6)

        chart_resp = self.client.get("/api/report/chart/accuracy_comparison.png")
        self.assertEqual(chart_resp.status_code, 200)
        self.assertEqual(chart_resp.headers["content-type"], "image/png")

        bad_chart = self.client.get("/api/report/chart/secret.png")
        self.assertEqual(bad_chart.status_code, 404)

    def test_compare_session_on_demand(self):
        with open(self.test_wav, "rb") as f:
            gen_resp = self.client.post(
                "/api/process-humming",
                files={"file": ("hum.wav", f, "audio/wav")},
                data={"instrument": "Grand Piano", "pitch_model": "ensemble"},
            )
        self.assertEqual(gen_resp.status_code, 200)
        sid = gen_resp.json()["session_id"]

        cmp_resp = self.client.post(f"/api/report/compare-session/{sid}")
        self.assertEqual(cmp_resp.status_code, 200)
        cmp_data = cmp_resp.json()
        self.assertEqual(cmp_data["session_id"], sid)
        self.assertEqual(len(cmp_data["comparisons"]), 6)
        pipelines = [r["pipeline"] for r in cmp_data["comparisons"]]
        self.assertIn("Basic Pitch (Neural CNN)", pipelines)
        self.assertIn("4-Model Ensemble + ScaleSnapper", pipelines)


if __name__ == "__main__":
    unittest.main()
