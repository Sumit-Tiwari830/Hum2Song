# Hum2Tune Studio v2.2: Neural Basic Pitch + Security + Dual Light/Dark Pro Studio UI Plan

## 1. Non-Negotiable Rule
All existing audio processing, RAG harmony, ScaleSnapper, EmotionDetector, StudioMixer, Clerk Auth, MongoDB Atlas RBAC (`master_admin` `kiransumit2232@gmail.com`), and all existing API routes remain 100% intact.

---

## 2. Backend Security & Neural Model Upgrades
1. **Security & Path Hardening:**
   - Update `.gitignore` to exclude `.env`, `backend/.env`, `frontend/.env`, `node_modules/`, `__pycache__/`, `backend/output/`, `backend/chroma_db/`.
   - Sanitize `/api/download/{filename}` in `backend/main.py` using `os.path.basename` and `OUTPUT_DIR` boundary verification.
2. **Spotify Basic Pitch Neural CNN Integration (`backend/src/pitch_detector.py`):**
   - Load `backend/models/nmp.onnx` (226 KB official Spotify Basic Pitch ONNX graph) via `onnxruntime` on CPU (Python 3.12 compatible, zero TensorFlow bloat).
   - Add `_estimate_f0_basic_pitch()` and `"basic_pitch"` mode to `PitchDetector.AVAILABLE_MODES`.
   - Upgrade `"ensemble"` to a **4-Model Hybrid Fusion**:
     1. **Spotify Basic Pitch (Neural CNN)** (`0.35` weight)
     2. **Probabilistic YIN (`pYIN`)** (`0.30` weight)
     3. **Deterministic YIN (`YIN`)** (`0.20` weight)
     4. **CQT Spectral Tracker (IJCAI 2023)** (`0.15` weight)
3. **Evaluation & Improvement Report (`backend/evaluate_models.py`):**
   - Benchmark all 6 pipelines (`pYIN`, `YIN`, `CQT`, `Basic Pitch Neural CNN`, `4-Model Ensemble`, `4-Model Ensemble + ScaleSnapper`).
   - Document exact accuracy, octave-error reduction, latency, and security improvements inside `evaluation_report/EVALUATION_REPORT.md`.

---

## 3. Frontend Pro Audio UI Redesign (Dual Light + Dark Theme)
- **Theme Engine (`tailwind.config.js` `darkMode: 'class'` + `index.css` CSS variables):**
  - **Light Mode ("Daylight Studio"):** Warm alabaster canvas (`#f6f7fb`), crisp white elevated cards (`#ffffff`), hairline borders (`#e2e8f0`), deep slate ink (`#0f172a`), refined teal/indigo/amber hardware accents.
  - **Dark Mode ("Midnight Mastering"):** Deep obsidian canvas (`#090c12`), matte graphite cards (`#111622`), subtle `white/10` hairline borders, high-contrast crisp typography.
- **Persistent Theme Toggle:** Sun/Moon toggle button in `Navbar.jsx` and `AuthPage.jsx`, syncing Tailwind classes and Clerk `<SignIn />` / `<SignUp />` appearance dynamically.
- **Crafted Product Polish:** Consistent typography, tactile faders, clean spacing, and zero generic AI rainbow clutter across all components (`AuthPage`, `Navbar`, `AudioRecorder`, `InstrumentSelector`, `AudioOutputCard`, `StemMixerCard`, `MultiModelCard`, `EmotionCard`, `RagHarmonyCard`, `PianoRollVisualizer`, `AdminDashboard`).
