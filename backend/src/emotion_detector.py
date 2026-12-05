"""
Acoustic Emotion & Mood Detector Module for Hum2Tune / Hum2Song FYP.

Extracts spectral, temporal, and pitch features from vocal humming audio 
to predict emotional Valence, Arousal, Tempo, and Mood categories.
"""

from dataclasses import dataclass
import numpy as np
import librosa


@dataclass
class EmotionAnalysis:
    primary_mood: str
    valence: float         # -1.0 (Sad/Tense) to +1.0 (Happy/Bright)
    arousal: float         # 0.0 (Calm) to 1.0 (Energetic/Excited)
    tempo_bpm: int
    energy_level: str      # Low, Medium, High
    brightness_hz: float
    description: str


class EmotionDetector:
    """Classifies acoustic emotion and psychological arousal from humming audio."""

    @classmethod
    def detect_emotion(cls, audio: np.ndarray, sr: int = 22050) -> EmotionAnalysis:
        """
        Analyze audio signal and determine emotional mood attributes.
        """
        if len(audio) == 0:
            return EmotionAnalysis(
                primary_mood="Neutral",
                valence=0.0,
                arousal=0.5,
                tempo_bpm=120,
                energy_level="Medium",
                brightness_hz=1500.0,
                description="Insufficient audio data for emotion extraction."
            )

        # 1. Temporal & Energy Features
        rms = librosa.feature.rms(y=audio)[0]
        mean_rms = float(np.mean(rms))

        # 2. Spectral Brightness
        centroid = librosa.feature.spectral_centroid(y=audio, sr=sr)[0]
        mean_centroid = float(np.mean(centroid))

        # 3. Tempo / Rhythm Estimation
        onset_env = librosa.onset.onset_strength(y=audio, sr=sr)
        try:
            tempo_arr = librosa.feature.tempo(onset_envelope=onset_env, sr=sr)
            tempo_bpm = int(round(float(tempo_arr[0])))
        except Exception:
            tempo_bpm = 110

        tempo_bpm = max(60, min(180, tempo_bpm))

        # 4. Normalized Valence & Arousal Mapping
        # Energy and Tempo directly drive Arousal (physiological excitation)
        arousal_score = (
            0.5 * min(1.0, mean_rms * 8.0) +
            0.5 * min(1.0, (tempo_bpm - 60.0) / 100.0)
        )
        arousal_score = round(float(np.clip(arousal_score, 0.1, 0.95)), 2)

        # Spectral Brightness and Tempo drive Valence (pleasantness / positivity)
        valence_score = (
            0.6 * min(1.0, (mean_centroid - 800.0) / 1800.0) +
            0.4 * min(1.0, (tempo_bpm - 70.0) / 90.0) - 0.2
        )
        valence_score = round(float(np.clip(valence_score, -0.9, 0.95)), 2)

        # 5. Categorical Mood Classification (Russell's Circumplex Model)
        if valence_score >= 0.1 and arousal_score >= 0.5:
            mood = "Joyful & Upbeat"
            desc = f"Bright spectral centroid ({int(mean_centroid)} Hz) and driving tempo ({tempo_bpm} BPM) suggest a happy, uplifting song tone."
            energy = "High"
        elif valence_score >= 0.0 and arousal_score < 0.5:
            mood = "Chill & Relaxed"
            desc = f"Smooth dynamics and gentle cadence ({tempo_bpm} BPM) express a calm, peaceful acoustic feel."
            energy = "Low"
        elif valence_score < 0.0 and arousal_score >= 0.5:
            mood = "Intense & Dramatic"
            desc = f"Strong vocal attack with darker timbre ({int(mean_centroid)} Hz) indicates a high-intensity, emotional performance."
            energy = "High"
        else:
            mood = "Melancholic & Reflective"
            desc = f"Minor-contour characteristics and relaxed tempo ({tempo_bpm} BPM) reflect an introspective, soulful mood."
            energy = "Low"

        return EmotionAnalysis(
            primary_mood=mood,
            valence=valence_score,
            arousal=arousal_score,
            tempo_bpm=tempo_bpm,
            energy_level=energy,
            brightness_hz=round(mean_centroid, 1),
            description=desc
        )
