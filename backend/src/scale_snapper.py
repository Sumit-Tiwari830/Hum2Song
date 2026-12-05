"""
Scale Snapper & Key Estimator Module for Hum2Tune / Hum2Song FYP.

Automatically estimates musical key signature from detected pitch notes 
and snaps microtonal/out-of-tune humming pitches to valid scale degrees.
"""

from dataclasses import dataclass
from typing import List
import numpy as np
from src.pitch_detector import PitchNote

NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]

# Krumhansl-Kessler key profiles for major and minor keys
MAJOR_PROFILE = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88]
MINOR_PROFILE = [6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17]

SCALE_PATTERNS = {
    "major": [0, 2, 4, 5, 7, 9, 11],
    "minor": [0, 2, 3, 5, 7, 8, 10],
    "pentatonic_major": [0, 2, 4, 7, 9],
    "pentatonic_minor": [0, 3, 5, 7, 10],
}


@dataclass
class KeyEstimation:
    key_name: str
    root_note: str
    scale_type: str
    confidence: float


class ScaleSnapper:
    """Estimates key signature and snaps out-of-tune notes to the nearest scale degree."""

    @staticmethod
    def estimate_key(notes: List[PitchNote]) -> KeyEstimation:
        """Estimate the most likely musical key signature from detected pitch notes."""
        if not notes:
            return KeyEstimation(key_name="C Major", root_note="C", scale_type="major", confidence=1.0)

        # Build pitch-class histogram weighted by note duration
        pc_weights = np.zeros(12, dtype=np.float32)
        for n in notes:
            pc = n.pitch_midi % 12
            pc_weights[pc] += max(0.1, n.duration)

        total_weight = np.sum(pc_weights)
        if total_weight > 0:
            pc_weights /= total_weight

        best_score = -1.0
        best_root = "C"
        best_scale = "major"

        for root_pc in range(12):
            # Major correlation
            rotated_major = np.roll(MAJOR_PROFILE, root_pc)
            score_maj = float(np.corrcoef(pc_weights, rotated_major)[0, 1])
            if np.isnan(score_maj):
                score_maj = 0.0

            if score_maj > best_score:
                best_score = score_maj
                best_root = NOTE_NAMES[root_pc]
                best_scale = "major"

            # Minor correlation
            rotated_minor = np.roll(MINOR_PROFILE, root_pc)
            score_min = float(np.corrcoef(pc_weights, rotated_minor)[0, 1])
            if np.isnan(score_min):
                score_min = 0.0

            if score_min > best_score:
                best_score = score_min
                best_root = NOTE_NAMES[root_pc]
                best_scale = "minor"

        confidence = max(0.5, min(0.99, (best_score + 1.0) / 2.0))
        key_label = f"{best_root} {'Major' if best_scale == 'major' else 'Minor'}"
        return KeyEstimation(
            key_name=key_label,
            root_note=best_root,
            scale_type=best_scale,
            confidence=round(confidence, 2)
        )

    @classmethod
    def snap_notes(
        cls,
        notes: List[PitchNote],
        root_name: str = "C",
        scale_type: str = "major"
    ) -> List[PitchNote]:
        """Snap each note to the nearest valid scale degree to eliminate off-key humming."""
        root_pc = NOTE_NAMES.index(root_name) if root_name in NOTE_NAMES else 0
        pattern = SCALE_PATTERNS.get(scale_type.lower(), SCALE_PATTERNS["major"])
        valid_pcs = set((root_pc + p) % 12 for p in pattern)

        snapped_notes = []
        for n in notes:
            orig_pc = n.pitch_midi % 12
            if orig_pc in valid_pcs:
                snapped_midi = n.pitch_midi
            else:
                # Find closest valid pitch class
                octave = n.pitch_midi // 12
                candidates = []
                for v_pc in valid_pcs:
                    for oct_shift in [-1, 0, 1]:
                        candidates.append((octave + oct_shift) * 12 + v_pc)
                snapped_midi = min(candidates, key=lambda c: abs(c - n.pitch_midi))

            # Calculate precise Hz for the snapped MIDI
            snapped_hz = float(440.0 * (2.0 ** ((snapped_midi - 69) / 12.0)))
            snapped_name = f"{NOTE_NAMES[snapped_midi % 12]}{(snapped_midi // 12) - 1}"

            snapped_notes.append(PitchNote(
                pitch_midi=snapped_midi,
                pitch_name=snapped_name,
                frequency_hz=round(snapped_hz, 2),
                start_time=n.start_time,
                end_time=n.end_time,
                velocity=n.velocity
            ))

        return snapped_notes
