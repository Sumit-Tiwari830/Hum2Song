---
title: Hum2Tune Studio
emoji: 🎵
colorFrom: cyan
colorTo: indigo
sdk: docker
app_port: 7860
pinned: false
---

# Hum2Tune Studio — Multi-Model Humming-to-Music Workstation

An end-to-end, self-hosted AI music creation workstation converting raw vocal humming into multi-track mixed audio & MIDI without proprietary generative APIs.

## Key Features
- **4-Model Pitch Ensemble:** Spotify Basic Pitch (Neural CNN ONNX) + pYIN + YIN + CQT Spectral Tracker (`IJCAI 2023`)
- **Diatonic Scale Auto-Tune:** Krumhansl-Kessler key estimation & scale snapping
- **Key-Transposed Vector RAG:** ChromaDB contour retrieval with acoustic emotion alignment
- **5-Stem Studio Mixer:** Lead Melody, Broken-Chord Arpeggios, Warm Bass, BPM-synced Drums, and Original Voice blend + Stereo Reverb
- **Role-Based Auth & Audit Logs:** Clerk Authentication + MongoDB Atlas RBAC (`master_admin`, `admin`, `user`)
