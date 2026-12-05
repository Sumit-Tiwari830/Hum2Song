"""
Multi-Model Pitch Detector Module for Hum2Tune / Hum2Song AI FYP Project.

Extracts musical note events, onset/offset times, pitch frequencies, velocity,
and MIDI note numbers from human humming audio signals using a 4-Model Ensemble:
  1. Spotify Basic Pitch (Neural CNN via ONNX Runtime) - handles vocal glides & harmonics
  2. pYIN (Probabilistic YIN) - smooth probabilistic pitch contour tracking
  3. YIN (Deterministic Autocorrelation) - crisp steady-state pitch estimation
  4. CQT Spectral Peak Tracker - Constant-Q Transform spectrogram peak tracking (IJCAI 2023)
"""

import os
from dataclasses import dataclass
import numpy as np
import librosa
import onnxruntime as ort

MODEL_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "models")
BASIC_PITCH_ONNX_PATH = os.path.join(MODEL_DIR, "nmp.onnx")
BP_AUDIO_SAMPLE_RATE = 22050
BP_AUDIO_N_SAMPLES = 43844
BP_N_OVERLAP_FRAMES = 30
BP_FFT_HOP = 256
BP_HOP_SIZE = BP_AUDIO_N_SAMPLES - (BP_N_OVERLAP_FRAMES * BP_FFT_HOP)
BP_MIDI_OFFSET = 21  # Piano key 0 corresponds to A0 (MIDI 21)


@dataclass
class PitchNote:
    """Represents a detected musical note event from humming audio."""
    pitch_midi: int
    pitch_name: str
    frequency_hz: float
    start_time: float
    end_time: float
    velocity: float = 0.8

    @property
    def duration(self) -> float:
        """Note duration in seconds."""
        return max(0.0, self.end_time - self.start_time)


class PitchDetector:
    """Detects musical pitches using single or 4-model neural+DSP ensemble fusion."""

    NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]
    AVAILABLE_MODES = ["ensemble", "basic_pitch", "pyin", "yin", "cqt"]

    _bp_session: ort.InferenceSession | None = None

    def __init__(self, min_freq: float = 65.0, max_freq: float = 1046.5):
        """
        Initialize PitchDetector.

        Args:
            min_freq (float): Minimum pitch frequency to track (C2 ~ 65 Hz).
            max_freq (float): Maximum pitch frequency to track (C6 ~ 1046.5 Hz).
        """
        self.min_freq = min_freq
        self.max_freq = max_freq

    @classmethod
    def _get_basic_pitch_session(cls) -> ort.InferenceSession | None:
        """Lazy-load Spotify Basic Pitch ONNX neural network session on CPU."""
        if cls._bp_session is None and os.path.exists(BASIC_PITCH_ONNX_PATH):
            cls._bp_session = ort.InferenceSession(
                BASIC_PITCH_ONNX_PATH,
                providers=["CPUExecutionProvider"]
            )
        return cls._bp_session

    @classmethod
    def hz_to_midi(cls, freq_hz: float) -> int:
        """Convert pitch frequency in Hz to nearest MIDI note number."""
        if freq_hz <= 0 or np.isnan(freq_hz):
            return 0
        return int(round(69 + 12 * np.log2(freq_hz / 440.0)))

    @classmethod
    def midi_to_note_name(cls, midi_num: int) -> str:
        """Convert MIDI note number (0-127) to standard note name string (e.g. 'A4', 'C#5')."""
        if midi_num <= 0 or midi_num > 127:
            return "N/A"
        octave = (midi_num // 12) - 1
        note_idx = midi_num % 12
        return f"{cls.NOTE_NAMES[note_idx]}{octave}"

    @classmethod
    def midi_to_hz(cls, midi_num: int) -> float:
        """Convert MIDI note number to frequency in Hz."""
        return 440.0 * (2.0 ** ((midi_num - 69) / 12.0))

    def _compute_rms_voiced_mask(
        self, audio: np.ndarray, hop_length: int, n_frames: int, energy_ratio: float = 0.08
    ) -> tuple[np.ndarray, np.ndarray]:
        """Compute per-frame RMS energy and a voiced energy gate."""
        rms = librosa.feature.rms(y=audio, frame_length=2048, hop_length=hop_length)[0]
        if len(rms) < n_frames:
            rms = np.pad(rms, (0, n_frames - len(rms)), mode="edge")
        elif len(rms) > n_frames:
            rms = rms[:n_frames]

        peak_rms = float(np.max(rms)) if len(rms) > 0 else 0.0
        threshold = max(1e-4, peak_rms * energy_ratio)
        return rms >= threshold, rms

    def _estimate_f0_basic_pitch(
        self, audio: np.ndarray, sr: int, hop_length: int = 512, note_threshold: float = 0.28
    ) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
        """
        Model 1: Spotify Basic Pitch Neural CNN (ONNX Runtime).
        Runs sliding 43844-sample windows at 22050 Hz and aligns frame posteriors
        onto the target hop_length time grid.
        """
        target_times = librosa.frames_to_time(
            np.arange(1 + len(audio) // hop_length), sr=sr, hop_length=hop_length
        )
        n_target = len(target_times)

        sess = self._get_basic_pitch_session()
        if sess is None or len(audio) == 0:
            return np.zeros(n_target, dtype=np.float32), np.zeros(n_target, dtype=bool), target_times

        # Resample to 22050 Hz if needed for Basic Pitch ONNX input
        if sr != BP_AUDIO_SAMPLE_RATE:
            bp_audio = librosa.resample(audio, orig_sr=sr, target_sr=BP_AUDIO_SAMPLE_RATE).astype(np.float32)
        else:
            bp_audio = audio.astype(np.float32)

        # Pad audio with half-overlap prefix matching Spotify Basic Pitch windowing
        half_overlap_samples = (BP_N_OVERLAP_FRAMES // 2) * BP_FFT_HOP
        padded = np.concatenate([np.zeros(half_overlap_samples, dtype=np.float32), bp_audio])

        windows = []
        for start_idx in range(0, len(padded), BP_HOP_SIZE):
            win = padded[start_idx:start_idx + BP_AUDIO_N_SAMPLES]
            if len(win) < BP_AUDIO_N_SAMPLES:
                win = np.pad(win, (0, BP_AUDIO_N_SAMPLES - len(win)))
            windows.append(win)
            if start_idx + BP_AUDIO_N_SAMPLES >= len(padded):
                break

        batch_input = np.stack(windows, axis=0)[..., np.newaxis].astype(np.float32)
        input_name = sess.get_inputs()[0].name
        note_out = sess.run(["StatefulPartitionedCall:1"], {input_name: batch_input})[0]  # [B, 172, 88]

        # Trim edge overlaps and concatenate across windows
        trim = BP_N_OVERLAP_FRAMES // 2
        trimmed = note_out[:, trim:-trim, :]  # [B, 142, 88]
        note_posterior = trimmed.reshape(-1, 88)

        # Time axis of Basic Pitch frames (~142 frames per BP_HOP_SIZE samples)
        bp_frame_sec = (BP_HOP_SIZE / float(BP_AUDIO_SAMPLE_RATE)) / float(trimmed.shape[1])
        bp_times = np.arange(len(note_posterior), dtype=np.float32) * bp_frame_sec

        # Restrict to vocal pitch range [min_freq, max_freq]
        min_midi = max(BP_MIDI_OFFSET, self.hz_to_midi(self.min_freq))
        max_midi = min(BP_MIDI_OFFSET + 87, self.hz_to_midi(self.max_freq))
        min_key_idx = min_midi - BP_MIDI_OFFSET
        max_key_idx = max_midi - BP_MIDI_OFFSET

        f0 = np.zeros(n_target, dtype=np.float32)
        valid = np.zeros(n_target, dtype=bool)
        energy_mask, _ = self._compute_rms_voiced_mask(audio, hop_length, n_target, energy_ratio=0.06)

        for i, t_sec in enumerate(target_times):
            bp_idx = int(np.searchsorted(bp_times, t_sec))
            bp_idx = min(max(0, bp_idx), len(note_posterior) - 1)
            probs = note_posterior[bp_idx, min_key_idx:max_key_idx + 1]
            if len(probs) == 0:
                continue
            best_local = int(np.argmax(probs))
            best_prob = float(probs[best_local])
            if best_prob >= note_threshold and energy_mask[i]:
                midi_p = min_midi + best_local
                f0[i] = float(self.midi_to_hz(midi_p))
                valid[i] = True

        return f0, valid, target_times

    def _estimate_f0_pyin(
        self, audio: np.ndarray, sr: int, frame_length: int = 2048, hop_length: int = 512
    ) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
        """Model 2: Probabilistic YIN pitch estimation."""
        f0, voiced_flag, _ = librosa.pyin(
            audio,
            fmin=self.min_freq,
            fmax=self.max_freq,
            sr=sr,
            frame_length=frame_length,
            hop_length=hop_length
        )
        times = librosa.frames_to_time(np.arange(len(f0)), sr=sr, hop_length=hop_length)
        valid = voiced_flag & ~np.isnan(f0) & (f0 > 0)
        return f0, valid, times

    def _estimate_f0_yin(
        self, audio: np.ndarray, sr: int, frame_length: int = 2048, hop_length: int = 512
    ) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
        """Model 3: Deterministic YIN autocorrelation pitch estimation."""
        f0 = librosa.yin(
            audio,
            fmin=self.min_freq,
            fmax=self.max_freq,
            sr=sr,
            frame_length=frame_length,
            hop_length=hop_length
        )
        times = librosa.frames_to_time(np.arange(len(f0)), sr=sr, hop_length=hop_length)
        energy_mask, _ = self._compute_rms_voiced_mask(audio, hop_length, len(f0))
        valid = energy_mask & ~np.isnan(f0) & (f0 >= self.min_freq) & (f0 <= self.max_freq)
        return f0, valid, times

    def _estimate_f0_cqt(
        self, audio: np.ndarray, sr: int, hop_length: int = 512
    ) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
        """Model 4: Constant-Q Transform (CQT) spectral peak pitch estimation (IJCAI 2023)."""
        fmin_c2 = librosa.note_to_hz("C2")
        n_bins = 60  # 5 octaves: C2 to B6
        cqt_mag = np.abs(librosa.cqt(audio, sr=sr, hop_length=hop_length, fmin=fmin_c2, n_bins=n_bins))
        cqt_freqs = librosa.cqt_frequencies(n_bins=n_bins, fmin=fmin_c2)

        peak_bins = np.argmax(cqt_mag, axis=0)
        f0 = cqt_freqs[peak_bins]
        times = librosa.frames_to_time(np.arange(len(f0)), sr=sr, hop_length=hop_length)

        energy_mask, _ = self._compute_rms_voiced_mask(audio, hop_length, len(f0))
        valid = energy_mask & (f0 >= self.min_freq) & (f0 <= self.max_freq)
        return f0, valid, times

    def _frames_to_notes(
        self,
        f0: np.ndarray,
        voiced_mask: np.ndarray,
        times: np.ndarray,
        min_note_duration: float = 0.08,
        rms_env: np.ndarray | None = None
    ) -> list[PitchNote]:
        """Convert frame-level f0 track into segmented, smoothed PitchNote events."""
        notes: list[PitchNote] = []
        current_midi = None
        start_t = 0.0
        pitch_buffer: list[float] = []
        vel_buffer: list[float] = []

        max_rms = float(np.max(rms_env)) if (rms_env is not None and len(rms_env) > 0) else 1.0
        max_rms = max(max_rms, 1e-6)

        def flush_note(end_t: float):
            if current_midi is not None and (end_t - start_t) >= min_note_duration:
                avg_hz = float(np.median(pitch_buffer))
                if vel_buffer:
                    norm_vel = float(np.clip(0.55 + 0.40 * (np.mean(vel_buffer) / max_rms), 0.55, 0.95))
                else:
                    norm_vel = 0.8
                notes.append(PitchNote(
                    pitch_midi=current_midi,
                    pitch_name=self.midi_to_note_name(current_midi),
                    frequency_hz=avg_hz,
                    start_time=float(start_t),
                    end_time=float(end_t),
                    velocity=round(norm_vel, 2)
                ))

        for i in range(len(f0)):
            freq = f0[i]
            is_voiced = bool(voiced_mask[i]) and not np.isnan(freq) and freq > 0

            if is_voiced:
                midi_val = self.hz_to_midi(float(freq))
                frame_rms = float(rms_env[i]) if (rms_env is not None and i < len(rms_env)) else 0.8

                if current_midi is None:
                    current_midi = midi_val
                    start_t = times[i]
                    pitch_buffer = [float(freq)]
                    vel_buffer = [frame_rms]
                elif midi_val == current_midi:
                    pitch_buffer.append(float(freq))
                    vel_buffer.append(frame_rms)
                else:
                    flush_note(times[i])
                    current_midi = midi_val
                    start_t = times[i]
                    pitch_buffer = [float(freq)]
                    vel_buffer = [frame_rms]
            else:
                if current_midi is not None:
                    flush_note(times[i])
                    current_midi = None
                    pitch_buffer = []
                    vel_buffer = []

        if current_midi is not None and len(times) > 0:
            flush_note(times[-1])

        return self._merge_short_gaps(notes, max_gap=0.04)

    @staticmethod
    def _merge_short_gaps(notes: list[PitchNote], max_gap: float = 0.04) -> list[PitchNote]:
        """Merge consecutive identical-pitch notes separated by tiny breath glitches."""
        if len(notes) <= 1:
            return notes

        merged: list[PitchNote] = [notes[0]]
        for nxt in notes[1:]:
            prev = merged[-1]
            if nxt.pitch_midi == prev.pitch_midi and (nxt.start_time - prev.end_time) <= max_gap:
                merged[-1] = PitchNote(
                    pitch_midi=prev.pitch_midi,
                    pitch_name=prev.pitch_name,
                    frequency_hz=round((prev.frequency_hz + nxt.frequency_hz) / 2.0, 2),
                    start_time=prev.start_time,
                    end_time=nxt.end_time,
                    velocity=max(prev.velocity, nxt.velocity)
                )
            else:
                merged.append(nxt)
        return merged

    def detect_notes_pyin(
        self,
        audio: np.ndarray,
        sr: int = 22050,
        frame_length: int = 2048,
        hop_length: int = 512,
        min_note_duration: float = 0.08
    ) -> list[PitchNote]:
        """Extract note events using Probabilistic YIN (pYIN) pitch tracking."""
        if len(audio) == 0:
            return []
        f0, valid, times = self._estimate_f0_pyin(audio, sr, frame_length, hop_length)
        _, rms = self._compute_rms_voiced_mask(audio, hop_length, len(f0))
        return self._frames_to_notes(f0, valid, times, min_note_duration, rms)

    def detect_notes_multimodel(
        self,
        audio: np.ndarray,
        sr: int = 22050,
        mode: str = "ensemble",
        frame_length: int = 2048,
        hop_length: int = 512,
        min_note_duration: float = 0.08
    ) -> tuple[list[PitchNote], dict]:
        """
        Multi-Model Pitch Detection supporting 4-Model Neural + DSP Ensemble Fusion
        (Spotify Basic Pitch CNN + pYIN + YIN + CQT) or individual pitch models.

        Returns:
            tuple[list[PitchNote], dict]: (detected_notes, multi_model_metadata)
        """
        if len(audio) == 0:
            return [], {"mode": mode, "models_used": [], "agreement_score": 0.0, "model_note_counts": {}}

        mode = mode.lower() if mode else "ensemble"
        if mode not in self.AVAILABLE_MODES:
            mode = "ensemble"

        if mode == "basic_pitch":
            f0, valid, times = self._estimate_f0_basic_pitch(audio, sr, hop_length)
            _, rms = self._compute_rms_voiced_mask(audio, hop_length, len(f0))
            notes = self._frames_to_notes(f0, valid, times, min_note_duration, rms)
            return notes, {
                "mode": "basic_pitch",
                "models_used": ["Spotify Basic Pitch (Neural CNN)"],
                "agreement_score": 1.0,
                "model_note_counts": {"BasicPitch": len(notes)}
            }

        if mode == "pyin":
            f0, valid, times = self._estimate_f0_pyin(audio, sr, frame_length, hop_length)
            _, rms = self._compute_rms_voiced_mask(audio, hop_length, len(f0))
            notes = self._frames_to_notes(f0, valid, times, min_note_duration, rms)
            return notes, {
                "mode": "pyin",
                "models_used": ["Probabilistic YIN (pYIN)"],
                "agreement_score": 1.0,
                "model_note_counts": {"pYIN": len(notes)}
            }

        if mode == "yin":
            f0, valid, times = self._estimate_f0_yin(audio, sr, frame_length, hop_length)
            _, rms = self._compute_rms_voiced_mask(audio, hop_length, len(f0))
            notes = self._frames_to_notes(f0, valid, times, min_note_duration, rms)
            return notes, {
                "mode": "yin",
                "models_used": ["Deterministic YIN"],
                "agreement_score": 1.0,
                "model_note_counts": {"YIN": len(notes)}
            }

        if mode == "cqt":
            f0, valid, times = self._estimate_f0_cqt(audio, sr, hop_length)
            _, rms = self._compute_rms_voiced_mask(audio, hop_length, len(f0))
            notes = self._frames_to_notes(f0, valid, times, min_note_duration, rms)
            return notes, {
                "mode": "cqt",
                "models_used": ["CQT Spectral Tracker (IJCAI 2023)"],
                "agreement_score": 1.0,
                "model_note_counts": {"CQT": len(notes)}
            }

        # Ensemble mode: Run all 4 models (Basic Pitch Neural CNN + pYIN + YIN + CQT)
        f0_bp, v_bp, _ = self._estimate_f0_basic_pitch(audio, sr, hop_length)
        f0_pyin, v_pyin, times_p = self._estimate_f0_pyin(audio, sr, frame_length, hop_length)
        f0_yin, v_yin, _ = self._estimate_f0_yin(audio, sr, frame_length, hop_length)
        f0_cqt, v_cqt, _ = self._estimate_f0_cqt(audio, sr, hop_length)

        has_bp = self._get_basic_pitch_session() is not None
        n_frames = min(len(f0_pyin), len(f0_yin), len(f0_cqt), len(f0_bp) if has_bp else len(f0_pyin))
        times = times_p[:n_frames]
        _, rms = self._compute_rms_voiced_mask(audio, hop_length, n_frames)

        notes_bp = self._frames_to_notes(f0_bp[:n_frames], v_bp[:n_frames], times, min_note_duration, rms) if has_bp else []
        notes_pyin = self._frames_to_notes(f0_pyin[:n_frames], v_pyin[:n_frames], times, min_note_duration, rms)
        notes_yin = self._frames_to_notes(f0_yin[:n_frames], v_yin[:n_frames], times, min_note_duration, rms)
        notes_cqt = self._frames_to_notes(f0_cqt[:n_frames], v_cqt[:n_frames], times, min_note_duration, rms)

        fused_f0 = np.zeros(n_frames, dtype=np.float32)
        fused_valid = np.zeros(n_frames, dtype=bool)
        agreed_frames = 0
        voiced_frames = 0

        for i in range(n_frames):
            candidates: list[tuple[float, float]] = []
            if has_bp and v_bp[i]:
                candidates.append((float(f0_bp[i]), 0.35))
            if v_pyin[i]:
                candidates.append((float(f0_pyin[i]), 0.30))
            if v_yin[i]:
                candidates.append((float(f0_yin[i]), 0.20))
            if v_cqt[i]:
                candidates.append((float(f0_cqt[i]), 0.15))

            # Require >= 2 active models, or 1 strong neural/probabilistic estimate
            if len(candidates) >= 2 or (len(candidates) == 1 and candidates[0][1] >= 0.30):
                voiced_frames += 1
                freqs = [c[0] for c in candidates]
                weights = [c[1] for c in candidates]
                midis = [self.hz_to_midi(f) for f in freqs]

                if len(candidates) >= 2:
                    # Find highest-weight cluster within +/- 1 semitone to reject octave jumps
                    best_cluster_weight = -1.0
                    best_cluster_freqs: list[float] = []
                    for anchor_m in set(midis):
                        c_freqs = [f for f, m in zip(freqs, midis) if abs(m - anchor_m) <= 1.0]
                        c_weight = sum(w for w, m in zip(weights, midis) if abs(m - anchor_m) <= 1.0)
                        if c_weight > best_cluster_weight:
                            best_cluster_weight = c_weight
                            best_cluster_freqs = c_freqs

                    if len(best_cluster_freqs) >= 2:
                        agreed_frames += 1
                        fused_f0[i] = float(np.median(best_cluster_freqs))
                    else:
                        fused_f0[i] = freqs[0]
                else:
                    fused_f0[i] = freqs[0]

                fused_valid[i] = True

        # Apply 3-frame median filter on voiced f0 to eliminate isolated 1-frame pitch spikes
        voiced_idx = np.where(fused_valid)[0]
        if len(voiced_idx) >= 3:
            smoothed_vals = fused_f0.copy()
            for k in range(1, len(voiced_idx) - 1):
                idx_prev, idx_curr, idx_next = voiced_idx[k - 1], voiced_idx[k], voiced_idx[k + 1]
                if idx_curr - idx_prev <= 2 and idx_next - idx_curr <= 2:
                    smoothed_vals[idx_curr] = float(np.median([fused_f0[idx_prev], fused_f0[idx_curr], fused_f0[idx_next]]))
            fused_f0 = smoothed_vals

        fused_notes = self._frames_to_notes(fused_f0, fused_valid, times, min_note_duration, rms)
        agreement_score = round(agreed_frames / max(1, voiced_frames), 3) if voiced_frames > 0 else 0.0

        models_used = [
            "Spotify Basic Pitch (Neural CNN)",
            "Probabilistic YIN (pYIN)",
            "Deterministic YIN",
            "CQT Spectral Tracker (IJCAI 2023)",
        ] if has_bp else [
            "Probabilistic YIN (pYIN)",
            "Deterministic YIN",
            "CQT Spectral Tracker (IJCAI 2023)",
        ]

        counts = {
            "pYIN": len(notes_pyin),
            "YIN": len(notes_yin),
            "CQT": len(notes_cqt),
            "Ensemble": len(fused_notes),
        }
        if has_bp:
            counts = {"BasicPitch": len(notes_bp), **counts}

        metadata = {
            "mode": "ensemble",
            "models_used": models_used,
            "agreement_score": agreement_score,
            "model_note_counts": counts,
        }
        return fused_notes, metadata
