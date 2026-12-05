"""
Unit tests for Multi-Model Pitch Ensemble, Key-Transposed Harmony,
StudioMixer, and FastAPI /api/remix endpoint.
"""

import os
import sys
import unittest
import numpy as np
import soundfile as sf
from fastapi.testclient import TestClient

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from src.pitch_detector import PitchDetector
from src.harmony_rag import MusicHarmonyRAG
from src.synthesizer import MusicSynthesizer
from src.mixer import StudioMixer
from main import app
from src.auth import get_current_user


class TestMultiModelAndMixer(unittest.TestCase):

    def setUp(self):
        app.dependency_overrides[get_current_user] = lambda: {
            "clerk_id": "test_clerk_user",
            "email": "testuser@example.com",
            "full_name": "Test User",
            "role": "user",
            "is_master": False,
            "is_active": True,
        }
        self.sr = 22050
        self.detector = PitchDetector()
        self.rag = MusicHarmonyRAG()
        self.synth = MusicSynthesizer(sample_rate=self.sr)
        self.mixer = StudioMixer(sample_rate=self.sr)
        self.client = TestClient(app)

        # Create clean 2-note melody test WAV (A4 -> C5)
        t = np.linspace(0, 0.5, int(self.sr * 0.5), endpoint=False)
        n1 = 0.6 * np.sin(2 * np.pi * 440.0 * t)
        gap = np.zeros(int(self.sr * 0.08))
        n2 = 0.6 * np.sin(2 * np.pi * 523.25 * t)
        self.audio = np.concatenate([n1, gap, n2]).astype(np.float32)

        self.test_wav = os.path.join(os.path.dirname(__file__), "temp_mm_hum.wav")
        sf.write(self.test_wav, self.audio, self.sr)

    def tearDown(self):
        app.dependency_overrides.clear()
        if os.path.exists(self.test_wav):
            os.remove(self.test_wav)

    def test_multimodel_pitch_ensemble_and_modes(self):
        notes, meta = self.detector.detect_notes_multimodel(self.audio, sr=self.sr, mode="ensemble")
        self.assertGreaterEqual(len(notes), 2)
        self.assertEqual(meta["mode"], "ensemble")
        self.assertGreaterEqual(len(meta["models_used"]), 3)
        self.assertGreater(meta["agreement_score"], 0.5)

        for single_mode in ("basic_pitch", "pyin", "yin", "cqt"):
            m_notes, m_meta = self.detector.detect_notes_multimodel(self.audio, sr=self.sr, mode=single_mode)
            self.assertGreater(len(m_notes), 0)
            self.assertEqual(m_meta["mode"], single_mode)

    def test_key_transposed_harmony_and_stems(self):
        notes, _ = self.detector.detect_notes_multimodel(self.audio, sr=self.sr, mode="ensemble")
        matches = self.rag.retrieve_best_harmony(
            notes, top_k=1, target_root="D", target_scale_type="minor", emotion_mood="Intense & Dramatic"
        )
        self.assertEqual(len(matches), 1)
        match = matches[0]
        self.assertIn("D", match.key_name)

        arp_notes = self.rag.build_chord_arpeggio_notes(match, duration_sec=2.0, tempo_bpm=120)
        bass_notes = self.rag.build_bassline_notes(match, duration_sec=2.0, tempo_bpm=120)
        self.assertGreater(len(arp_notes), 4)
        self.assertGreater(len(bass_notes), 2)

    def test_studio_mixer_drums_and_stereo_master(self):
        drums = self.mixer.generate_drum_track(duration_sec=2.0, tempo_bpm=120, style="Pop Beat")
        self.assertEqual(len(drums), int(2.0 * self.sr))
        self.assertFalse(np.all(drums == 0.0))

        lead = 0.5 * np.sin(2 * np.pi * 440.0 * np.linspace(0, 2.0, 2 * self.sr, endpoint=False)).astype(np.float32)
        master = self.mixer.mix_stems(lead_audio=lead, drums_audio=drums, reverb_amount=0.3)
        self.assertEqual(master.ndim, 2)
        self.assertEqual(master.shape[1], 2)
        self.assertLessEqual(float(np.max(np.abs(master))), 0.95)

    def test_api_process_and_live_remix(self):
        with open(self.test_wav, "rb") as f:
            resp = self.client.post(
                "/api/process-humming",
                files={"file": ("hum.wav", f, "audio/wav")},
                data={
                    "instrument": "Grand Piano",
                    "chord_instrument": "Strings",
                    "drum_style": "Lo-Fi Chill",
                    "pitch_model": "ensemble",
                    "enable_rag_backing": "true",
                    "add_harmony_layer": "true"
                }
            )

        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertIn("pitch_model_info", data)
        self.assertIn("stems", data)
        self.assertIn("multitrack_midi_url", data)
        self.assertEqual(data["pitch_model_info"]["mode"], "ensemble")

        # Verify multi-track MIDI download works
        mt_resp = self.client.get(data["multitrack_midi_url"])
        self.assertEqual(mt_resp.status_code, 200)

        # Verify live /api/remix endpoint
        remix_resp = self.client.post(
            "/api/remix",
            json={
                "session_id": data["session_id"],
                "lead_instrument": "Flute",
                "chord_instrument": "Acoustic Guitar",
                "drum_style": "Pop Beat",
                "lead_vol": 0.9,
                "chords_vol": 0.6,
                "bass_vol": 0.7,
                "drums_vol": 0.5,
                "vocal_vol": 0.2,
                "reverb_amount": 0.35,
                "add_harmony_layer": True
            }
        )
        self.assertEqual(remix_resp.status_code, 200)
        remix_data = remix_resp.json()
        self.assertNotEqual(remix_data["synthesized_audio_url"], data["synthesized_audio_url"])
        self.assertEqual(remix_data["mix_settings"]["lead_instrument"], "Flute")


if __name__ == "__main__":
    unittest.main()
