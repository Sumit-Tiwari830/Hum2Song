"""
FastAPI Backend & React Frontend Server for Hum2Tune / Hum2Song AI FYP Project.

Multi-Model & Multi-Track Mixing System:
  - Multi-Model Pitch Ensemble (pYIN + YIN + CQT Spectral Fusion)
  - Acoustic Emotion Classifier (Valence / Arousal / Tempo)
  - Key Estimator & Diatonic Scale Snapper (Auto-Tune)
  - Key-Transposed Vector RAG Harmony & Broken-Chord Generator
  - Multi-Stem Synthesizer + Procedural Drum Groove + Studio Reverb/Mastering Mixer
  - Live Re-Mix API (/api/remix) & Multi-Track MIDI Export
"""

import json
import os
import time
import uuid
from contextlib import asynccontextmanager
import numpy as np
import soundfile as sf
from fastapi import FastAPI, UploadFile, File, Form, HTTPException, Depends, Request, Query
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from src.audio_processor import AudioProcessor
from src.pitch_detector import PitchDetector, PitchNote
from src.synthesizer import MusicSynthesizer
from src.harmony_rag import MusicHarmonyRAG, HarmonyMatch
from src.scale_snapper import ScaleSnapper
from src.emotion_detector import EmotionDetector
from src.mixer import StudioMixer
from src.database import get_db, MASTER_ADMIN_EMAIL
from src.auth import get_current_user, require_admin, get_clerk_publishable_key


@asynccontextmanager
async def lifespan(app_instance: FastAPI):
    """Ensure permanent Master Admin exists in MongoDB on server startup."""
    try:
        get_db().ensure_master_admin()
    except Exception as exc:
        print(f"[Startup Warning] MongoDB Master Admin sync skipped: {exc}")
    yield


app = FastAPI(
    title="Hum2Tune Studio Multi-Model API",
    description="Multi-Model Humming-to-Music Ensemble, RAG Harmony, RBAC & Multi-Track Mixing API",
    version="2.1.0",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
OUTPUT_DIR = os.path.join(BASE_DIR, "output")

FRONTEND_DIST = os.path.abspath(os.path.join(BASE_DIR, "..", "frontend", "dist"))
if not os.path.exists(FRONTEND_DIST):
    FRONTEND_DIST = os.path.join(BASE_DIR, "frontend", "dist")

os.makedirs(OUTPUT_DIR, exist_ok=True)

# Initialize core engines
processor = AudioProcessor(target_sr=22050)
pitch_detector = PitchDetector()
synthesizer = MusicSynthesizer(sample_rate=22050)
rag_engine = MusicHarmonyRAG(db_dir=os.path.join(BASE_DIR, "chroma_db"))
studio_mixer = StudioMixer(sample_rate=22050)


class PitchNoteResponse(BaseModel):
    pitch_midi: int
    pitch_name: str
    frequency_hz: float
    start_time: float
    end_time: float
    duration: float


class ProcessHummingResponse(BaseModel):
    session_id: str
    num_notes_detected: int
    notes: list[PitchNoteResponse]
    synthesized_audio_url: str
    midi_file_url: str
    multitrack_midi_url: str
    rag_harmony: dict
    emotion: dict
    key_detected: dict
    pitch_model_info: dict
    stems: dict
    mix_settings: dict


class RemixRequest(BaseModel):
    session_id: str
    lead_instrument: str = "Grand Piano"
    chord_instrument: str = "Acoustic Guitar"
    drum_style: str = "Auto (By Mood)"
    lead_vol: float = 0.85
    chords_vol: float = 0.55
    bass_vol: float = 0.60
    drums_vol: float = 0.55
    vocal_vol: float = 0.0
    reverb_amount: float = 0.28
    add_harmony_layer: bool = True


def _serialize_notes(notes: list[PitchNote]) -> list[dict]:
    return [
        {
            "pitch_midi": n.pitch_midi,
            "pitch_name": n.pitch_name,
            "frequency_hz": float(n.frequency_hz),
            "start_time": float(n.start_time),
            "end_time": float(n.end_time),
            "velocity": float(n.velocity)
        }
        for n in notes
    ]


def _deserialize_notes(raw: list[dict]) -> list[PitchNote]:
    return [
        PitchNote(
            pitch_midi=int(d["pitch_midi"]),
            pitch_name=d["pitch_name"],
            frequency_hz=float(d["frequency_hz"]),
            start_time=float(d["start_time"]),
            end_time=float(d["end_time"]),
            velocity=float(d.get("velocity", 0.8))
        )
        for d in raw
    ]


def _render_and_mix_session(
    session_id: str,
    notes: list[PitchNote],
    harmony: HarmonyMatch | None,
    tempo_bpm: int,
    emotion_mood: str,
    lead_instrument: str,
    chord_instrument: str,
    drum_style: str,
    enable_backing: bool,
    lead_vol: float,
    chords_vol: float,
    bass_vol: float,
    drums_vol: float,
    vocal_vol: float,
    reverb_amount: float,
    add_harmony_layer: bool,
    mix_tag: str = ""
) -> tuple[str, str, dict, dict]:
    """Synthesize individual musical stems, mix with StudioMixer, and export multi-track MIDI."""
    sr = synthesizer.sr
    total_dur = max(1.0, max(n.end_time for n in notes) + 0.5)

    # 1. Lead Melody Stem
    lead_audio = synthesizer.synthesize_tune(
        notes, instrument=lead_instrument, add_harmony_layer=add_harmony_layer
    )
    lead_file = f"stem_{session_id}_lead.wav"
    sf.write(os.path.join(OUTPUT_DIR, lead_file), lead_audio, sr)

    # 2. Chords Arpeggio & Bassline Stems
    chord_notes: list[PitchNote] = []
    bass_notes: list[PitchNote] = []
    if enable_backing and harmony:
        chord_notes = rag_engine.build_chord_arpeggio_notes(
            harmony=harmony, duration_sec=total_dur, tempo_bpm=tempo_bpm, style="arpeggio"
        )
        chords_audio = synthesizer.synthesize_tune(chord_notes, instrument=chord_instrument)

        bass_notes = rag_engine.build_bassline_notes(
            harmony=harmony, duration_sec=total_dur, tempo_bpm=tempo_bpm
        )
        bass_audio = synthesizer.synthesize_tune(bass_notes, instrument="Warm Bass")
    else:
        chords_audio = np.zeros(len(lead_audio), dtype=np.float32)
        bass_audio = np.zeros(len(lead_audio), dtype=np.float32)

    chords_file = f"stem_{session_id}_chords.wav"
    bass_file = f"stem_{session_id}_bass.wav"
    sf.write(os.path.join(OUTPUT_DIR, chords_file), chords_audio, sr)
    sf.write(os.path.join(OUTPUT_DIR, bass_file), bass_audio, sr)

    # 3. Procedural Drum Groove Stem
    resolved_drum_style = studio_mixer.resolve_drum_style(drum_style, emotion_mood)
    if enable_backing and resolved_drum_style != "Acoustic (No Drums)":
        drums_audio = studio_mixer.generate_drum_track(
            duration_sec=total_dur, tempo_bpm=tempo_bpm, style=resolved_drum_style
        )
    else:
        drums_audio = np.zeros(len(lead_audio), dtype=np.float32)

    drums_file = f"stem_{session_id}_drums.wav"
    sf.write(os.path.join(OUTPUT_DIR, drums_file), drums_audio, sr)

    # 4. Cleaned Vocal Hum Stem (load from saved stem if present)
    vocal_file = f"stem_{session_id}_vocal.wav"
    vocal_path = os.path.join(OUTPUT_DIR, vocal_file)
    if os.path.exists(vocal_path):
        vocal_audio, _ = sf.read(vocal_path)
        if vocal_audio.ndim > 1:
            vocal_audio = np.mean(vocal_audio, axis=1)
        vocal_audio = vocal_audio.astype(np.float32)
    else:
        vocal_audio = np.zeros(len(lead_audio), dtype=np.float32)

    # 5. Studio DSP Mastering & Multi-Stem Mix
    eff_chords_vol = chords_vol if enable_backing else 0.0
    eff_bass_vol = bass_vol if enable_backing else 0.0
    eff_drums_vol = drums_vol if enable_backing else 0.0

    master_stereo = studio_mixer.mix_stems(
        lead_audio=lead_audio,
        chords_audio=chords_audio,
        bass_audio=bass_audio,
        drums_audio=drums_audio,
        vocal_audio=vocal_audio,
        lead_vol=lead_vol,
        chords_vol=eff_chords_vol,
        bass_vol=eff_bass_vol,
        drums_vol=eff_drums_vol,
        vocal_vol=vocal_vol,
        reverb_amount=reverb_amount
    )

    suffix = f"_{mix_tag}" if mix_tag else ""
    master_file = f"tune_{session_id}{suffix}.wav"
    sf.write(os.path.join(OUTPUT_DIR, master_file), master_stereo, sr)

    # 6. Export Single-Track & Multi-Track MIDI
    mt_midi_file = f"tune_{session_id}_multitrack.mid"
    synthesizer.export_multitrack_midi(
        lead_notes=notes,
        chord_notes=chord_notes,
        bass_notes=bass_notes,
        output_path=os.path.join(OUTPUT_DIR, mt_midi_file),
        bpm=tempo_bpm,
        lead_instrument=lead_instrument,
        chord_instrument=chord_instrument
    )

    stems_urls = {
        "master_url": f"/api/download/{master_file}",
        "lead_url": f"/api/download/{lead_file}",
        "chords_url": f"/api/download/{chords_file}",
        "bass_url": f"/api/download/{bass_file}",
        "drums_url": f"/api/download/{drums_file}",
        "vocal_url": f"/api/download/{vocal_file}" if os.path.exists(vocal_path) else None
    }

    mix_settings = {
        "lead_instrument": lead_instrument,
        "chord_instrument": chord_instrument,
        "drum_style": resolved_drum_style,
        "lead_vol": lead_vol,
        "chords_vol": eff_chords_vol,
        "bass_vol": eff_bass_vol,
        "drums_vol": eff_drums_vol,
        "vocal_vol": vocal_vol,
        "reverb_amount": reverb_amount,
        "add_harmony_layer": add_harmony_layer
    }

    return master_file, mt_midi_file, stems_urls, mix_settings


class RoleUpdateRequest(BaseModel):
    email: str
    role: str  # "admin" or "user"


@app.get("/health")
def health_check():
    """Server health check endpoint."""
    return {"status": "ok", "service": "Hum2Tune Multi-Model API"}


@app.get("/api/auth/config")
def get_auth_config():
    """Return Clerk public publishable key for frontend initialization."""
    return {
        "clerk_publishable_key": get_clerk_publishable_key(),
        "master_admin_email": MASTER_ADMIN_EMAIL
    }


@app.get("/api/auth/me")
async def get_my_profile(
    request: Request,
    current_user: dict = Depends(get_current_user)
):
    """Sync authenticated Clerk user with MongoDB and return profile + role."""
    db = get_db()
    db.log_activity(
        action="AUTH_LOGIN",
        actor_email=current_user["email"],
        actor_role=current_user["role"],
        target="Hum2Tune Studio",
        details={"full_name": current_user.get("full_name", "")},
        status="SUCCESS",
        ip_address=request.client.host if request.client else ""
    )
    return {
        "user": current_user,
        "is_admin": current_user.get("role") in ("admin", "master_admin"),
        "is_master_admin": current_user.get("role") == "master_admin"
    }


@app.get("/api/my/history")
async def get_my_generations(current_user: dict = Depends(get_current_user)):
    """Return generation history for the currently signed-in user."""
    db = get_db()
    items = db.get_generations(user_email=current_user["email"], limit=30)
    return {"generations": items}


@app.get("/api/admin/overview")
async def admin_overview(admin_user: dict = Depends(require_admin)):
    """Admin KPI summary metrics."""
    db = get_db()
    return db.get_admin_overview()


@app.get("/api/admin/users")
async def admin_list_users(admin_user: dict = Depends(require_admin)):
    """List all registered users and their roles."""
    db = get_db()
    return {"users": db.list_all_users()}


@app.post("/api/admin/users/role")
async def admin_update_user_role(
    payload: RoleUpdateRequest,
    request: Request,
    admin_user: dict = Depends(require_admin)
):
    """Promote a user to Admin or revoke Admin privileges (Master Admin is protected)."""
    db = get_db()
    try:
        updated = db.update_user_role(
            target_email=payload.email,
            new_role=payload.role,
            actor_email=admin_user["email"],
            actor_role=admin_user["role"]
        )
        action_name = "PROMOTE_ADMIN" if payload.role == "admin" else "DEMOTE_ADMIN"
        db.log_activity(
            action=action_name,
            actor_email=admin_user["email"],
            actor_role=admin_user["role"],
            target=payload.email.strip().lower(),
            details={"new_role": payload.role},
            status="SUCCESS",
            ip_address=request.client.host if request.client else ""
        )
        return {"user": updated}
    except PermissionError as exc:
        db.log_activity(
            action="ROLE_CHANGE_BLOCKED",
            actor_email=admin_user["email"],
            actor_role=admin_user["role"],
            target=payload.email.strip().lower(),
            details={"attempted_role": payload.role, "reason": str(exc)},
            status="DENIED",
            ip_address=request.client.host if request.client else ""
        )
        raise HTTPException(status_code=403, detail=str(exc))
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@app.delete("/api/admin/users/{target_email}")
async def admin_delete_user(
    target_email: str,
    request: Request,
    admin_user: dict = Depends(require_admin)
):
    """Delete a user account (Master Admin is permanent and protected from deletion)."""
    db = get_db()
    try:
        deleted = db.delete_user_by_email(
            target_email=target_email,
            actor_email=admin_user["email"],
            actor_role=admin_user["role"]
        )
        db.log_activity(
            action="DELETE_USER",
            actor_email=admin_user["email"],
            actor_role=admin_user["role"],
            target=target_email.strip().lower(),
            details={"deleted": deleted},
            status="SUCCESS",
            ip_address=request.client.host if request.client else ""
        )
        return {"deleted": deleted, "email": target_email.strip().lower()}
    except PermissionError as exc:
        db.log_activity(
            action="DELETE_USER_BLOCKED",
            actor_email=admin_user["email"],
            actor_role=admin_user["role"],
            target=target_email.strip().lower(),
            details={"reason": str(exc)},
            status="DENIED",
            ip_address=request.client.host if request.client else ""
        )
        raise HTTPException(status_code=403, detail=str(exc))
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@app.get("/api/admin/logs")
async def admin_get_logs(
    limit: int = Query(120, ge=1, le=500),
    action: str = Query("ALL"),
    email: str = Query(""),
    admin_user: dict = Depends(require_admin)
):
    """Retrieve system activity and audit logs for Admin Console."""
    db = get_db()
    logs = db.get_activity_logs(limit=limit, action_filter=action, email_filter=email)
    return {"logs": logs}


@app.get("/api/admin/generations")
async def admin_get_generations(
    limit: int = Query(100, ge=1, le=200),
    admin_user: dict = Depends(require_admin)
):
    """List all music generation sessions across all users."""
    db = get_db()
    return {"generations": db.get_generations(limit=limit)}


@app.get("/api/instruments")
def get_instruments():
    """Return available synth instruments, pitch models, and drum styles."""
    return {
        "instruments": MusicSynthesizer.INSTRUMENTS,
        "pitch_models": PitchDetector.AVAILABLE_MODES,
        "drum_styles": StudioMixer.DRUM_STYLES
    }


@app.post("/api/process-humming", response_model=ProcessHummingResponse)
async def process_humming(
    request: Request,
    file: UploadFile = File(...),
    instrument: str = Form("Grand Piano"),
    chord_instrument: str = Form("Acoustic Guitar"),
    drum_style: str = Form("Auto (By Mood)"),
    pitch_model: str = Form("ensemble"),
    enable_rag_backing: bool = Form(True),
    add_harmony_layer: bool = Form(True),
    reverb_amount: float = Form(0.28),
    current_user: dict = Depends(get_current_user)
):
    """
    Multi-Model humming-to-music pipeline:
      1. Preprocess & Denoise audio (saves cleaned vocal stem)
      2. Acoustic Emotion Extraction (Valence, Arousal, Tempo)
      3. Multi-Model Pitch Ensemble (pYIN + YIN + CQT)
      4. Key Estimation & Auto-Tune Scale Snapping
      5. Key-Transposed Vector RAG Harmony Retrieval
      6. Multi-Stem Synthesis (Lead, Broken Chords, Bass, Drums) & Studio DSP Mix
    """
    session_id = str(uuid.uuid4())[:8]
    temp_input_path = os.path.join(OUTPUT_DIR, f"input_{session_id}_{file.filename}")

    try:
        with open(temp_input_path, "wb") as f:
            content = await file.read()
            f.write(content)

        # 1. Preprocess Audio & save cleaned vocal stem for optional blending
        preprocessed_audio, sr = processor.preprocess(temp_input_path)
        vocal_stem_path = os.path.join(OUTPUT_DIR, f"stem_{session_id}_vocal.wav")
        sf.write(vocal_stem_path, preprocessed_audio, sr)

        # 2. Extract Acoustic Emotion & Tempo
        emotion_res = EmotionDetector.detect_emotion(preprocessed_audio, sr=sr)
        emotion_dict = {
            "primary_mood": emotion_res.primary_mood,
            "valence": emotion_res.valence,
            "arousal": emotion_res.arousal,
            "tempo_bpm": emotion_res.tempo_bpm,
            "energy_level": emotion_res.energy_level,
            "brightness_hz": emotion_res.brightness_hz,
            "description": emotion_res.description
        }

        # 3. Multi-Model Pitch Detection
        raw_notes, model_info = pitch_detector.detect_notes_multimodel(
            preprocessed_audio, sr=sr, mode=pitch_model
        )

        if not raw_notes:
            raw_notes = [PitchNote(pitch_midi=60, pitch_name="C4", frequency_hz=261.63, start_time=0.0, end_time=1.0)]

        # 4. Estimate Musical Key Signature & Auto-Tune Scale Snapping
        key_res = ScaleSnapper.estimate_key(raw_notes)
        notes = ScaleSnapper.snap_notes(raw_notes, root_name=key_res.root_note, scale_type=key_res.scale_type)

        key_dict = {
            "key_name": key_res.key_name,
            "root_note": key_res.root_note,
            "scale_type": key_res.scale_type,
            "confidence": key_res.confidence
        }

        # 5. Query Key-Transposed Vector RAG Harmony Engine
        rag_matches = rag_engine.retrieve_best_harmony(
            notes,
            top_k=1,
            target_root=key_res.root_note,
            target_scale_type=key_res.scale_type,
            emotion_mood=emotion_res.primary_mood
        )
        top_harmony = rag_matches[0] if rag_matches else None

        # 6. Multi-Stem Render & Studio Mastering Mix
        master_file, mt_midi_file, stems_urls, mix_settings = _render_and_mix_session(
            session_id=session_id,
            notes=notes,
            harmony=top_harmony,
            tempo_bpm=emotion_res.tempo_bpm,
            emotion_mood=emotion_res.primary_mood,
            lead_instrument=instrument,
            chord_instrument=chord_instrument,
            drum_style=drum_style,
            enable_backing=enable_rag_backing,
            lead_vol=0.88,
            chords_vol=0.55,
            bass_vol=0.60,
            drums_vol=0.52,
            vocal_vol=0.0,
            reverb_amount=reverb_amount,
            add_harmony_layer=add_harmony_layer
        )

        # Export standard lead MIDI too
        midi_filename = f"tune_{session_id}.mid"
        synthesizer.export_midi(notes, os.path.join(OUTPUT_DIR, midi_filename), bpm=emotion_res.tempo_bpm)

        # Persist session state for instant live /api/remix
        session_state = {
            "session_id": session_id,
            "notes": _serialize_notes(notes),
            "tempo_bpm": emotion_res.tempo_bpm,
            "emotion_mood": emotion_res.primary_mood,
            "enable_backing": enable_rag_backing,
            "harmony": {
                "genre": top_harmony.genre,
                "key_name": top_harmony.key_name,
                "chord_names": top_harmony.chord_names,
                "chord_midis": top_harmony.chord_midis,
                "similarity_score": top_harmony.similarity_score,
                "description": top_harmony.description
            } if top_harmony else None
        }
        with open(os.path.join(OUTPUT_DIR, f"session_{session_id}.json"), "w") as sf_json:
            json.dump(session_state, sf_json)

        notes_resp = [
            PitchNoteResponse(
                pitch_midi=n.pitch_midi,
                pitch_name=n.pitch_name,
                frequency_hz=round(n.frequency_hz, 2),
                start_time=round(n.start_time, 2),
                end_time=round(n.end_time, 2),
                duration=round(n.duration, 2)
            ) for n in notes
        ]

        rag_resp = {
            "genre": top_harmony.genre if top_harmony else "N/A",
            "key_name": top_harmony.key_name if top_harmony else "N/A",
            "chord_names": top_harmony.chord_names if top_harmony else [],
            "description": top_harmony.description if top_harmony else "N/A",
            "similarity_score": round(top_harmony.similarity_score, 3) if top_harmony else 0.0
        }

        # Persist generation record & audit log in MongoDB
        try:
            db = get_db()
            db.record_generation(
                session_id=session_id,
                user_email=current_user["email"],
                clerk_id=current_user.get("clerk_id", ""),
                filename=file.filename or "recording.wav",
                pitch_model=pitch_model,
                instrument=instrument,
                chord_instrument=chord_instrument,
                drum_style=mix_settings["drum_style"],
                emotion_mood=emotion_res.primary_mood,
                key_name=key_res.key_name,
                num_notes=len(notes),
                rag_genre=rag_resp["genre"],
                audio_url=f"/api/download/{master_file}",
                midi_url=f"/api/download/{midi_filename}",
                multitrack_midi_url=f"/api/download/{mt_midi_file}"
            )
            db.log_activity(
                action="GENERATE_TUNE",
                actor_email=current_user["email"],
                actor_role=current_user["role"],
                target=session_id,
                details={
                    "pitch_model": pitch_model,
                    "instrument": instrument,
                    "chord_instrument": chord_instrument,
                    "drum_style": mix_settings["drum_style"],
                    "key": key_res.key_name,
                    "mood": emotion_res.primary_mood,
                    "notes_detected": len(notes)
                },
                status="SUCCESS",
                ip_address=request.client.host if request.client else ""
            )
        except Exception as log_exc:
            print(f"[Audit Log Warning] Failed to record generation: {log_exc}")

        return ProcessHummingResponse(
            session_id=session_id,
            num_notes_detected=len(notes),
            notes=notes_resp,
            synthesized_audio_url=f"/api/download/{master_file}",
            midi_file_url=f"/api/download/{midi_filename}",
            multitrack_midi_url=f"/api/download/{mt_midi_file}",
            rag_harmony=rag_resp,
            emotion=emotion_dict,
            key_detected=key_dict,
            pitch_model_info=model_info,
            stems=stems_urls,
            mix_settings=mix_settings
        )

    except HTTPException:
        raise
    except Exception as e:
        import traceback
        traceback.print_exc()
        try:
            get_db().log_activity(
                action="API_ERROR",
                actor_email=current_user.get("email", "unknown"),
                actor_role=current_user.get("role", "user"),
                target="/api/process-humming",
                details={"error": str(e)},
                status="ERROR",
                ip_address=request.client.host if request.client else ""
            )
        except Exception:
            pass
        raise HTTPException(status_code=500, detail=f"Audio analysis error: {str(e)}")

    finally:
        if os.path.exists(temp_input_path):
            os.remove(temp_input_path)


@app.post("/api/remix")
async def remix_session(
    req: RemixRequest,
    request: Request,
    current_user: dict = Depends(get_current_user)
):
    """
    Instantly re-mix stems or swap instruments/drum grooves for an existing session
    without re-running pitch detection.
    """
    session_path = os.path.join(OUTPUT_DIR, f"session_{req.session_id}.json")
    if not os.path.exists(session_path):
        raise HTTPException(status_code=404, detail="Session not found. Please generate a track first.")

    with open(session_path, "r") as f:
        state = json.load(f)

    notes = _deserialize_notes(state["notes"])
    h_data = state.get("harmony")
    harmony = HarmonyMatch(**h_data) if h_data else None

    mix_tag = str(uuid.uuid4())[:6]
    master_file, mt_midi_file, stems_urls, mix_settings = _render_and_mix_session(
        session_id=req.session_id,
        notes=notes,
        harmony=harmony,
        tempo_bpm=state["tempo_bpm"],
        emotion_mood=state["emotion_mood"],
        lead_instrument=req.lead_instrument,
        chord_instrument=req.chord_instrument,
        drum_style=req.drum_style,
        enable_backing=True,
        lead_vol=req.lead_vol,
        chords_vol=req.chords_vol,
        bass_vol=req.bass_vol,
        drums_vol=req.drums_vol,
        vocal_vol=req.vocal_vol,
        reverb_amount=req.reverb_amount,
        add_harmony_layer=req.add_harmony_layer,
        mix_tag=mix_tag
    )

    try:
        db = get_db()
        db.update_generation_remix(
            session_id=req.session_id,
            audio_url=f"/api/download/{master_file}",
            instrument=req.lead_instrument,
            chord_instrument=req.chord_instrument,
            drum_style=mix_settings["drum_style"]
        )
        db.log_activity(
            action="REMIX_STEMS",
            actor_email=current_user["email"],
            actor_role=current_user["role"],
            target=req.session_id,
            details={
                "lead_instrument": req.lead_instrument,
                "chord_instrument": req.chord_instrument,
                "drum_style": req.drum_style,
                "reverb": req.reverb_amount
            },
            status="SUCCESS",
            ip_address=request.client.host if request.client else ""
        )
    except Exception:
        pass

    return {
        "session_id": req.session_id,
        "synthesized_audio_url": f"/api/download/{master_file}",
        "multitrack_midi_url": f"/api/download/{mt_midi_file}",
        "stems": stems_urls,
        "mix_settings": mix_settings
    }


@app.get("/api/download/{filename}")
def download_file(filename: str):
    """Download synthesized WAV audio or MIDI file with path-traversal protection."""
    safe_name = os.path.basename(filename)
    if not safe_name or safe_name != filename:
        raise HTTPException(status_code=400, detail="Invalid filename")

    output_root = os.path.abspath(OUTPUT_DIR)
    file_path = os.path.abspath(os.path.join(output_root, safe_name))
    if not file_path.startswith(output_root + os.sep):
        raise HTTPException(status_code=400, detail="Invalid file path")

    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="File not found")

    media_type = "audio/wav" if safe_name.endswith(".wav") else "audio/midi"
    return FileResponse(file_path, media_type=media_type, filename=safe_name)


REPORT_DIR = os.path.join(BASE_DIR, "evaluation_report")
ALLOWED_CHARTS = {"accuracy_comparison.png", "latency_comparison.png"}


@app.post("/api/report/compare-session/{session_id}")
async def compare_models_on_session(
    session_id: str,
    request: Request,
    current_user: dict = Depends(get_current_user)
):
    """
    On-demand live comparison across all pitch models (Basic Pitch CNN, pYIN, YIN, CQT,
    4-Model Ensemble, and Ensemble + ScaleSnapper) on an existing recorded/uploaded session.
    """
    safe_sid = os.path.basename(session_id)
    vocal_path = os.path.join(OUTPUT_DIR, f"stem_{safe_sid}_vocal.wav")
    if not os.path.exists(vocal_path):
        raise HTTPException(status_code=404, detail="Session vocal stem not found. Please generate a track first.")

    audio, sr = sf.read(vocal_path)
    if audio.ndim > 1:
        audio = np.mean(audio, axis=1)
    audio = audio.astype(np.float32)
    audio_dur = max(0.1, len(audio) / float(sr))

    pipelines = [
        ("Basic Pitch (Neural CNN)", "basic_pitch", False),
        ("pYIN (Probabilistic)", "pyin", False),
        ("YIN (Autocorrelation)", "yin", False),
        ("CQT (IJCAI 2023)", "cqt", False),
        ("4-Model Ensemble", "ensemble", False),
        ("4-Model Ensemble + ScaleSnapper", "ensemble", True),
    ]

    rows = []
    ensemble_agreement = 0.0
    detected_key_name = "C Major"

    for label, mode, apply_snap in pipelines:
        t0 = time.perf_counter()
        raw_notes, meta = pitch_detector.detect_notes_multimodel(audio, sr=sr, mode=mode)
        corrections = 0
        final_notes = raw_notes

        if apply_snap and raw_notes:
            key_est = ScaleSnapper.estimate_key(raw_notes)
            detected_key_name = key_est.key_name
            snapped = ScaleSnapper.snap_notes(raw_notes, root_name=key_est.root_note, scale_type=key_est.scale_type)
            corrections = sum(1 for r, s in zip(raw_notes, snapped) if r.pitch_midi != s.pitch_midi)
            final_notes = snapped

        latency_ms = round((time.perf_counter() - t0) * 1000.0, 2)
        if mode == "ensemble" and not apply_snap:
            ensemble_agreement = round(float(meta.get("agreement_score", 0.0)) * 100.0, 1)

        pitches = [n.pitch_name for n in final_notes]
        pitch_range = f"{min(final_notes, key=lambda n: n.pitch_midi).pitch_name}–{max(final_notes, key=lambda n: n.pitch_midi).pitch_name}" if final_notes else "—"
        rows.append({
            "pipeline": label,
            "mode": mode,
            "notes_detected": len(final_notes),
            "latency_ms": latency_ms,
            "rtf": round((latency_ms / 1000.0) / audio_dur, 4),
            "pitch_range": pitch_range,
            "scale_corrections": corrections,
            "preview_notes": pitches[:8]
        })

    try:
        get_db().log_activity(
            action="GENERATE_REPORT",
            actor_email=current_user["email"],
            actor_role=current_user["role"],
            target=safe_sid,
            details={"audio_duration_sec": round(audio_dur, 2), "agreement_pct": ensemble_agreement},
            status="SUCCESS",
            ip_address=request.client.host if request.client else ""
        )
    except Exception:
        pass

    return {
        "session_id": safe_sid,
        "audio_duration_sec": round(audio_dur, 2),
        "detected_key": detected_key_name,
        "ensemble_agreement_pct": ensemble_agreement,
        "comparisons": rows
    }


@app.get("/api/report/benchmark")
async def get_benchmark_report(current_user: dict = Depends(get_current_user)):
    """Return existing ground-truth benchmark results without re-running unless requested."""
    json_path = os.path.join(REPORT_DIR, "benchmark_results.json")
    md_path = os.path.join(REPORT_DIR, "EVALUATION_REPORT.md")

    if not os.path.exists(json_path):
        return {
            "available": False,
            "dataset": None,
            "summary": [],
            "charts": {}
        }

    with open(json_path, "r") as f:
        data = json.load(f)

    md_text = ""
    if os.path.exists(md_path):
        with open(md_path, "r") as f:
            md_text = f.read()

    return {
        "available": True,
        "dataset": data.get("dataset"),
        "summary": data.get("summary", []),
        "markdown": md_text,
        "charts": {
            "accuracy": "/api/report/chart/accuracy_comparison.png",
            "latency": "/api/report/chart/latency_comparison.png"
        }
    }


@app.post("/api/report/benchmark/run")
async def run_benchmark_report(
    request: Request,
    current_user: dict = Depends(get_current_user)
):
    """On-demand execution of evaluate_models.py benchmark when user clicks Run Report."""
    from evaluate_models import run_benchmark
    run_benchmark(dataset_dir=None, output_dir=REPORT_DIR)

    try:
        get_db().log_activity(
            action="RUN_BENCHMARK",
            actor_email=current_user["email"],
            actor_role=current_user["role"],
            target="ground_truth_suite",
            details={"output_dir": "evaluation_report"},
            status="SUCCESS",
            ip_address=request.client.host if request.client else ""
        )
    except Exception:
        pass

    return await get_benchmark_report(current_user=current_user)


@app.get("/api/report/chart/{chart_name}")
def get_benchmark_chart(chart_name: str):
    """Serve generated PNG evaluation chart securely."""
    safe_chart = os.path.basename(chart_name)
    if safe_chart not in ALLOWED_CHARTS:
        raise HTTPException(status_code=404, detail="Chart not found")
    chart_path = os.path.join(REPORT_DIR, safe_chart)
    if not os.path.exists(chart_path):
        raise HTTPException(status_code=404, detail="Chart has not been generated yet")
    return FileResponse(chart_path, media_type="image/png", filename=safe_chart)


@app.get("/api/report/download")
def download_benchmark_report():
    """Download the generated Markdown evaluation report."""
    md_path = os.path.join(REPORT_DIR, "EVALUATION_REPORT.md")
    if not os.path.exists(md_path):
        raise HTTPException(status_code=404, detail="Report not generated yet")
    return FileResponse(md_path, media_type="text/markdown", filename="Hum2Tune_Evaluation_Report.md")


if os.path.exists(FRONTEND_DIST):
    app.mount("/", StaticFiles(directory=FRONTEND_DIST, html=True), name="frontend")
