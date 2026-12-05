# Hum2Tune / Hum2Song AI: Multi-Model & Multi-Track Mixing Architecture Plan

## Goal
Upgrade the existing single-tune pipeline into a **Multi-Model Ensemble + Multi-Track Studio Mixing System** that extracts cleaner, more accurate melodies, transposes harmonies to the detected musical key, synthesizes expressive multi-instrument stems (Lead, Arpeggiated Chords, Bass, Drums, Optional Vocal Blend), and provides an interactive live mixer with studio DSP mastering.

---

## 1. Multi-Model AI Pipeline

### A. Multi-Model Pitch Ensemble (`backend/src/pitch_detector.py`)
Instead of relying on a single pitch tracker (`pYIN`), run a **3-Model Acoustic Ensemble**:
1. **Model 1 — pYIN (Probabilistic YIN):** Smooth probabilistic vocal contour tracking.
2. **Model 2 — YIN (Deterministic Autocorrelation):** Fast, sharp frame-level fundamental frequency tracking.
3. **Model 3 — CQT Harmonic Spectral Tracker:** Constant-Q Transform pitch estimation (inspired by *Humming2Music*, IJCAI 2023) resilient to breathiness and vibrato.
4. **Ensemble Consensus & Melody Smoothing:**
   - Weighted median frame voting across active voiced frames.
   - Micro-glitch filtering (removes spurious octave jumps `< 80 ms`).
   - Computes inter-model agreement score (`agreement_score`) for transparency in the UI.
   - Feeds clean notes into `ScaleSnapper` (Krumhansl-Kessler key detection + diatonic snapping).

### B. Multi-Model Emotion & Harmony Fusion (`backend/src/emotion_detector.py` & `harmony_rag.py`)
- **Emotion Classifier:** Extracts RMS energy, spectral centroid, and tempo BPM to classify Valence/Arousal mood.
- **Key-Aware Vector RAG + IJCAI 2023 Jaccard Template Matching:**
  - Queries ChromaDB vector embeddings AND scores candidate progressions by diatonic key/scale overlap (`Sim_chord`) and mood alignment.
  - **Automatic Key Transposition:** Transposes retrieved chord progressions (`I-V-vi-IV`, `i-VI-III-VII`, etc.) into the user's actual detected key signature so melody and backing chords never clash.

---

## 2. Multi-Track Arrangement & "Good Melody" DSP Mixing (`backend/src/synthesizer.py` & `backend/src/mixer.py`)

Instead of outputting a single flat tune, generate **5 independent musical stems**:
1. **Lead Melody Stem (`lead.wav`):** Warm low-pass filtered instrument synthesis with smooth legato note transitions and stereo richness (Grand Piano, Synth Lead, Acoustic Guitar, Flute, Strings, 8-Bit Chiptune).
2. **Broken-Chord & Pad Stem (`chords.wav`):** Rhythmic arpeggiated broken chords (inspired by IJCAI 2023 Broken Chord module) synced to BPM & key.
3. **Bassline Stem (`bass.wav`):** Warm sub/electric bass locked to chord root progression and groove.
4. **Procedural Drum Groove Stem (`drums.wav`):** Synthesized Kick, Snare, and Hi-Hat patterns adapted to genre/mood (`Pop Beat`, `Lo-Fi Chill`, `Rock Groove`, `Cinematic Pulse`, `Acoustic / Off`).
5. **Cleaned Vocal Hum Stem (`vocal.wav`):** Preprocessed user humming normalized for optional blending into the final mix.

### Studio Mastering Chain (`StudioMixer`)
- Multi-tap algorithmic stereo reverb for depth and cohesion ("good melody" feel).
- Soft-knee compression & peak limiting (`tanh` soft saturation + headroom normalization) to prevent clipping.
- Interactive **Re-Mix API (`POST /api/remix`)** allowing instant re-balancing of Lead, Chords, Bass, Drums, Original Hum, Reverb, and Instrument choices without re-running pitch detection.
- **Multi-Track MIDI Export:** Exports 4-track `.mid` (Lead, Arpeggio Chords, Bass, Drums).

---

## 3. Frontend Studio Mixer UI (`frontend/src/`)
- **Multi-Model Selector:** Choose `Ensemble (pYIN + YIN + CQT)` or individual pitch models, plus Lead Instrument, Backing Instrument, and Drum Groove Style.
- **Multi-Model Insights:** Displays pitch model consensus score alongside Emotion & Auto-Tune Key cards.
- **Interactive Stem Mixer (`StemMixerCard.jsx`):** Live volume sliders + Mute/Solo toggles for each stem, Reverb control, and one-click **"Apply Custom Mix"** to hear updated studio master + download stems & multi-track MIDI.
