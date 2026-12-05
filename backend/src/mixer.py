"""
Studio Multi-Track Mixer & DSP Mastering Engine for Hum2Tune / Hum2Song AI.

Synthesizes BPM-synced procedural drum grooves, applies stereo panning,
multi-tap algorithmic studio reverb, soft-knee dynamic saturation, and
produces mastered multi-stem stereo WAV mixes.
"""

import numpy as np
import scipy.signal


class StudioMixer:
    """Multi-track audio mixer, drum groove generator, and DSP mastering chain."""

    DRUM_STYLES = ["Auto (By Mood)", "Pop Beat", "Lo-Fi Chill", "Rock Groove", "Cinematic Pulse", "Acoustic (No Drums)"]

    def __init__(self, sample_rate: int = 22050):
        self.sr = sample_rate

    def _synth_kick(self, duration: float = 0.22) -> np.ndarray:
        """Synthesize a punchy kick drum hit."""
        n = int(duration * self.sr)
        t = np.linspace(0, duration, n, endpoint=False)
        # Pitch sweep from 135 Hz down to 46 Hz
        freq_sweep = 46.0 + 90.0 * np.exp(-28.0 * t)
        phase = 2.0 * np.pi * np.cumsum(freq_sweep) / self.sr
        body = np.sin(phase) * np.exp(-9.0 * t)
        click = 0.25 * np.sin(2.0 * np.pi * 1800.0 * t) * np.exp(-120.0 * t)
        return (body + click).astype(np.float32)

    def _synth_snare(self, duration: float = 0.16) -> np.ndarray:
        """Synthesize a crisp snare/clap drum hit."""
        n = int(duration * self.sr)
        t = np.linspace(0, duration, n, endpoint=False)
        rng = np.random.default_rng(42)
        noise = rng.standard_normal(n).astype(np.float32)
        b, a = scipy.signal.butter(2, [900.0 / (0.5 * self.sr), 6500.0 / (0.5 * self.sr)], btype="band")
        snare_noise = scipy.signal.lfilter(b, a, noise) * np.exp(-18.0 * t)
        body = 0.45 * np.sin(2.0 * np.pi * 185.0 * t) * np.exp(-22.0 * t)
        return (0.75 * snare_noise + body).astype(np.float32)

    def _synth_hihat(self, duration: float = 0.06, open_hat: bool = False) -> np.ndarray:
        """Synthesize a crisp closed or open hi-hat."""
        n = int(duration * self.sr)
        t = np.linspace(0, duration, n, endpoint=False)
        rng = np.random.default_rng(99)
        noise = rng.standard_normal(n).astype(np.float32)
        b, a = scipy.signal.butter(2, min(0.9, 5500.0 / (0.5 * self.sr)), btype="high")
        hat = scipy.signal.lfilter(b, a, noise)
        decay = 18.0 if open_hat else 55.0
        return (0.45 * hat * np.exp(-decay * t)).astype(np.float32)

    @classmethod
    def resolve_drum_style(cls, requested_style: str, emotion_mood: str = "Neutral") -> str:
        """Resolve 'Auto (By Mood)' to a concrete groove style."""
        if requested_style and requested_style != "Auto (By Mood)":
            return requested_style
        if "Chill" in emotion_mood or "Reflective" in emotion_mood:
            return "Lo-Fi Chill"
        if "Intense" in emotion_mood:
            return "Rock Groove"
        return "Pop Beat"

    def generate_drum_track(
        self,
        duration_sec: float,
        tempo_bpm: int = 120,
        style: str = "Pop Beat"
    ) -> np.ndarray:
        """Generate a BPM-synced procedural drum track (Kick, Snare, Hi-Hat)."""
        total_samples = max(self.sr, int(duration_sec * self.sr))
        if style == "Acoustic (No Drums)" or duration_sec <= 0:
            return np.zeros(total_samples, dtype=np.float32)

        drum_buf = np.zeros(total_samples, dtype=np.float32)
        beat_sec = 60.0 / max(60, min(180, tempo_bpm))
        step_sec = beat_sec / 2.0  # Eighth-note step grid (8 steps per 4/4 bar)

        kick = self._synth_kick()
        snare = self._synth_snare()
        hihat = self._synth_hihat(0.05, open_hat=False)

        # 8-step bar patterns (steps 0..7)
        if style == "Lo-Fi Chill":
            kick_steps = {0, 3}
            snare_steps = {2, 6}
            hat_steps = {0, 2, 4, 6}
            hat_gain = 0.28
        elif style == "Rock Groove":
            kick_steps = {0, 3, 4}
            snare_steps = {2, 6}
            hat_steps = set(range(8))
            hat_gain = 0.42
        elif style == "Cinematic Pulse":
            kick_steps = {0, 2, 4, 6}
            snare_steps = {4}
            hat_steps = {1, 3, 5, 7}
            hat_gain = 0.25
        else:  # Pop Beat
            kick_steps = {0, 4, 5}
            snare_steps = {2, 6}
            hat_steps = set(range(8))
            hat_gain = 0.35

        def place_hit(hit: np.ndarray, sample_idx: int, gain: float):
            end_idx = min(total_samples, sample_idx + len(hit))
            length = end_idx - sample_idx
            if length > 0:
                drum_buf[sample_idx:end_idx] += hit[:length] * gain

        step = 0
        t_cur = 0.0
        while t_cur < duration_sec - 0.05:
            bar_pos = step % 8
            s_idx = int(t_cur * self.sr)
            if bar_pos in kick_steps:
                place_hit(kick, s_idx, 0.80)
            if bar_pos in snare_steps:
                place_hit(snare, s_idx, 0.58)
            if bar_pos in hat_steps:
                accent = hat_gain * (1.15 if bar_pos % 2 == 0 else 0.75)
                place_hit(hihat, s_idx, accent)
            t_cur += step_sec
            step += 1

        peak = np.max(np.abs(drum_buf))
        if peak > 0:
            drum_buf = (drum_buf / peak) * 0.80
        return drum_buf

    def apply_stereo_reverb(self, mono_audio: np.ndarray, amount: float = 0.25) -> np.ndarray:
        """
        Apply a clean multi-tap stereo algorithmic reverb to give the melody studio depth.
        Returns stereo (N, 2) float32 array.
        """
        n = len(mono_audio)
        stereo = np.stack([mono_audio, mono_audio], axis=1).astype(np.float32)
        if amount <= 0.01 or n < 512:
            return stereo

        amount = float(np.clip(amount, 0.0, 0.85))
        # Multi-tap early reflections + warm tail delays (ms)
        left_taps = [(23, 0.42), (47, 0.30), (79, 0.20), (113, 0.12)]
        right_taps = [(29, 0.42), (53, 0.30), (83, 0.20), (127, 0.12)]

        wet_l = np.zeros(n, dtype=np.float32)
        wet_r = np.zeros(n, dtype=np.float32)

        for ms, gain in left_taps:
            d = int((ms / 1000.0) * self.sr)
            if d < n:
                wet_l[d:] += mono_audio[:-d] * gain

        for ms, gain in right_taps:
            d = int((ms / 1000.0) * self.sr)
            if d < n:
                wet_r[d:] += mono_audio[:-d] * gain

        # Warm high-frequency damping on reverb tail
        b, a = scipy.signal.butter(1, min(0.85, 3200.0 / (0.5 * self.sr)), btype="low")
        wet_l = scipy.signal.lfilter(b, a, wet_l).astype(np.float32)
        wet_r = scipy.signal.lfilter(b, a, wet_r).astype(np.float32)

        wet = np.stack([wet_l, wet_r], axis=1)
        return ((1.0 - 0.35 * amount) * stereo + amount * wet).astype(np.float32)

    @staticmethod
    def _pan_stereo(mono_audio: np.ndarray, pan: float = 0.0) -> np.ndarray:
        """Constant-power stereo panning (-1.0 Left, 0.0 Center, +1.0 Right)."""
        pan_norm = float(np.clip(pan, -1.0, 1.0))
        angle = (pan_norm + 1.0) * (np.pi / 4.0)
        left_gain = np.cos(angle)
        right_gain = np.sin(angle)
        return np.stack([mono_audio * left_gain, mono_audio * right_gain], axis=1).astype(np.float32)

    def mix_stems(
        self,
        lead_audio: np.ndarray,
        chords_audio: np.ndarray | None = None,
        bass_audio: np.ndarray | None = None,
        drums_audio: np.ndarray | None = None,
        vocal_audio: np.ndarray | None = None,
        lead_vol: float = 0.85,
        chords_vol: float = 0.55,
        bass_vol: float = 0.60,
        drums_vol: float = 0.55,
        vocal_vol: float = 0.0,
        reverb_amount: float = 0.28
    ) -> np.ndarray:
        """
        Mix individual musical stems into a warm, balanced, studio-mastered stereo WAV.
        """
        candidates = [a for a in [lead_audio, chords_audio, bass_audio, drums_audio, vocal_audio] if a is not None and len(a) > 0]
        if not candidates:
            return np.zeros((self.sr, 2), dtype=np.float32)

        max_len = max(len(a) for a in candidates)

        def pad_mono(arr: np.ndarray | None) -> np.ndarray:
            if arr is None or len(arr) == 0:
                return np.zeros(max_len, dtype=np.float32)
            if len(arr) < max_len:
                return np.pad(arr, (0, max_len - len(arr))).astype(np.float32)
            return arr[:max_len].astype(np.float32)

        lead_m = pad_mono(lead_audio) * float(np.clip(lead_vol, 0.0, 1.5))
        chords_m = pad_mono(chords_audio) * float(np.clip(chords_vol, 0.0, 1.5))
        bass_m = pad_mono(bass_audio) * float(np.clip(bass_vol, 0.0, 1.5))
        drums_m = pad_mono(drums_audio) * float(np.clip(drums_vol, 0.0, 1.5))
        vocal_m = pad_mono(vocal_audio) * float(np.clip(vocal_vol, 0.0, 1.5))

        # Apply studio reverb to melodic & vocal layers for cohesion
        lead_stereo = self.apply_stereo_reverb(lead_m, amount=reverb_amount)
        chords_stereo = self.apply_stereo_reverb(chords_m, amount=min(0.65, reverb_amount * 1.25))
        # Subtle stereo width on chords via slight L/R offset
        if len(chords_stereo) > 220:
            chords_stereo[180:, 1] = chords_stereo[:-180, 1] * 0.96

        bass_stereo = self._pan_stereo(bass_m, pan=0.0)
        drums_stereo = self._pan_stereo(drums_m, pan=0.02)
        vocal_stereo = self.apply_stereo_reverb(vocal_m, amount=min(0.5, reverb_amount))

        master = lead_stereo + chords_stereo + bass_stereo + drums_stereo + vocal_stereo

        # Gentle sub-40Hz rumble high-pass filter
        if len(master) > 32:
            b, a = scipy.signal.butter(2, 40.0 / (0.5 * self.sr), btype="high")
            master[:, 0] = scipy.signal.lfilter(b, a, master[:, 0])
            master[:, 1] = scipy.signal.lfilter(b, a, master[:, 1])

        # Soft-knee warm mastering limiter (tanh saturation + -1 dBFS ceiling)
        master = np.tanh(master * 0.95).astype(np.float32)
        peak = float(np.max(np.abs(master)))
        if peak > 0:
            master = (master / peak) * 0.89

        return master
