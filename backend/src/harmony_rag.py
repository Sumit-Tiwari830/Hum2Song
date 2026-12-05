"""
Music Harmony RAG (Retrieval-Augmented Generation) & Arrangement Engine for Hum2Tune FYP.

Combines ChromaDB vector similarity search with IJCAI 2023 Jaccard scale similarity,
automatic key transposition, emotion-aware progression ranking, broken-chord arpeggiation,
and bassline generation for rich multi-track mixing.
"""

import os
from dataclasses import dataclass
import numpy as np
import chromadb
from chromadb.config import Settings

from src.pitch_detector import PitchNote, PitchDetector
from src.synthesizer import MusicSynthesizer

NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]


@dataclass
class HarmonyMatch:
    """Represents a retrieved (and optionally key-transposed) harmony progression."""
    genre: str
    key_name: str
    chord_names: list[str]
    chord_midis: list[list[int]]  # Polyphonic MIDI note numbers for each chord
    similarity_score: float
    description: str


class MusicHarmonyRAG:
    """RAG system for melody contour matching, key transposition, and multi-stem backing generation."""

    HARMONY_KNOWLEDGE_BASE = [
        {
            "id": "pop_major_1",
            "genre": "Pop / Bright",
            "key_name": "C Major",
            "base_root": "C",
            "scale_type": "major",
            "chord_names": ["C", "G", "Am", "F"],
            "chord_midis": [[48, 52, 55], [43, 47, 50], [45, 48, 52], [41, 45, 48]],
            "contour": [0, 4, 7, 2, -2, 5, 0],
            "mood_tags": ["Joyful & Upbeat", "Neutral"],
            "description": "Upbeat classic I-V-vi-IV pop progression."
        },
        {
            "id": "pop_minor_1",
            "genre": "Emotional Pop",
            "key_name": "A Minor",
            "base_root": "A",
            "scale_type": "minor",
            "chord_names": ["Am", "F", "C", "G"],
            "chord_midis": [[45, 48, 52], [41, 45, 48], [48, 52, 55], [43, 47, 50]],
            "contour": [0, -3, 3, 2, -5, 0],
            "mood_tags": ["Melancholic & Reflective", "Intense & Dramatic"],
            "description": "Emotional i-VI-III-VII minor progression."
        },
        {
            "id": "jazz_lofi_1",
            "genre": "Jazz / Lofi",
            "key_name": "C Major 7",
            "base_root": "C",
            "scale_type": "major",
            "chord_names": ["Dm7", "G7", "Cmaj7", "A7"],
            "chord_midis": [[50, 53, 57, 60], [43, 47, 50, 53], [48, 52, 55, 59], [45, 49, 52, 55]],
            "contour": [2, 5, -1, 4, 0, 7],
            "mood_tags": ["Chill & Relaxed"],
            "description": "Sophisticated ii-V-I-VI jazz/lofi turnaround."
        },
        {
            "id": "rock_blues_1",
            "genre": "Rock / Blues",
            "key_name": "E Minor",
            "base_root": "E",
            "scale_type": "minor",
            "chord_names": ["Em", "Am", "Em", "B7"],
            "chord_midis": [[40, 43, 47], [45, 48, 52], [40, 43, 47], [47, 51, 54, 57]],
            "contour": [0, 5, 0, 7, -3, 2],
            "mood_tags": ["Intense & Dramatic", "Joyful & Upbeat"],
            "description": "Driving rock i-iv-i-V7 progression."
        },
        {
            "id": "cinematic_epic_1",
            "genre": "Cinematic / Epic",
            "key_name": "A Minor",
            "base_root": "A",
            "scale_type": "minor",
            "chord_names": ["Am", "F", "Dm", "E7"],
            "chord_midis": [[45, 48, 52], [41, 45, 48], [50, 53, 57], [40, 44, 47, 50]],
            "contour": [0, -4, 2, 6, -2, 0],
            "mood_tags": ["Intense & Dramatic", "Melancholic & Reflective"],
            "description": "Dramatic orchestral i-VI-iv-V7 progression."
        },
        {
            "id": "acoustic_ballad_1",
            "genre": "Acoustic Ballad",
            "key_name": "C Major",
            "base_root": "C",
            "scale_type": "major",
            "chord_names": ["C", "Em", "F", "G"],
            "chord_midis": [[48, 52, 55], [40, 43, 47], [41, 45, 48], [43, 47, 50]],
            "contour": [0, 2, 4, 5, 7, 4, 2],
            "mood_tags": ["Chill & Relaxed", "Joyful & Upbeat"],
            "description": "Warm I-iii-IV-V melodic ballad progression."
        },
        {
            "id": "synthwave_drive_1",
            "genre": "Synthwave / Electronic",
            "key_name": "A Minor",
            "base_root": "A",
            "scale_type": "minor",
            "chord_names": ["Am", "G", "F", "G"],
            "chord_midis": [[45, 48, 52], [43, 47, 50], [41, 45, 48], [43, 47, 50]],
            "contour": [0, -2, -4, -2, 0, 3],
            "mood_tags": ["Intense & Dramatic", "Joyful & Upbeat"],
            "description": "Driving i-VII-VI-VII modern synthwave progression."
        }
    ]

    def __init__(self, db_dir: str = None):
        """Initialize ChromaDB vector database and populate harmony knowledge base."""
        if db_dir:
            os.makedirs(db_dir, exist_ok=True)
            self.client = chromadb.PersistentClient(path=db_dir)
        else:
            self.client = chromadb.Client(Settings(is_persistent=False))

        self.collection = self.client.get_or_create_collection(
            name="music_harmonies",
            metadata={"hnsw:space": "cosine"}
        )

        self._populate_db()

    def _contour_to_embedding(self, contour: list[float], target_dim: int = 16) -> list[float]:
        """Convert pitch contour intervals into a fixed-length normalized vector embedding."""
        if not contour or all(v == 0.0 for v in contour):
            vec = np.ones(target_dim, dtype=np.float32) * 0.25
        else:
            arr = np.array(contour, dtype=np.float32)
            if len(arr) != target_dim:
                x_old = np.linspace(0, 1, len(arr))
                x_new = np.linspace(0, 1, target_dim)
                vec = np.interp(x_new, x_old, arr)
            else:
                vec = arr

        norm = np.linalg.norm(vec)
        if norm > 0:
            vec = vec / norm
        return vec.tolist()

    def _populate_db(self):
        """Index harmony knowledge base into ChromaDB (upserts new entries if KB expanded)."""
        ids = []
        embeddings = []
        metadatas = []
        documents = []

        for item in self.HARMONY_KNOWLEDGE_BASE:
            ids.append(item["id"])
            emb = self._contour_to_embedding(item["contour"])
            embeddings.append(emb)
            metadatas.append({
                "genre": item["genre"],
                "key_name": item["key_name"],
                "chord_names": ",".join(item["chord_names"]),
                "description": item["description"]
            })
            documents.append(f"{item['genre']} in {item['key_name']} ({item['description']})")

        self.collection.upsert(
            ids=ids,
            embeddings=embeddings,
            metadatas=metadatas,
            documents=documents
        )

    def extract_melody_contour(self, notes: list[PitchNote]) -> list[float]:
        """Extract pitch interval contour from detected PitchNotes."""
        if not notes or len(notes) < 2:
            return [0.0, 2.0, 4.0]

        midi_pitches = [n.pitch_midi for n in notes]
        root = midi_pitches[0]
        intervals = [float(p - root) for p in midi_pitches]
        if all(x == 0.0 for x in intervals):
            return [0.0, 0.1, 0.0]
        return intervals

    @staticmethod
    def _transpose_chord_name(chord_name: str, semitone_shift: int) -> str:
        """Transpose a chord symbol (e.g., 'Am', 'Cmaj7', 'G7') by semitone_shift."""
        if semitone_shift == 0 or not chord_name:
            return chord_name

        # Parse 1 or 2 char root note
        if len(chord_name) >= 2 and chord_name[1] in ("#", "b"):
            root_str = chord_name[:2]
            suffix = chord_name[2:]
        else:
            root_str = chord_name[:1]
            suffix = chord_name[1:]

        flat_map = {"Db": "C#", "Eb": "D#", "Gb": "F#", "Ab": "G#", "Bb": "A#"}
        root_norm = flat_map.get(root_str, root_str)
        if root_norm not in NOTE_NAMES:
            return chord_name

        new_idx = (NOTE_NAMES.index(root_norm) + semitone_shift) % 12
        return f"{NOTE_NAMES[new_idx]}{suffix}"

    @classmethod
    def transpose_to_key(
        cls,
        kb_item: dict,
        target_root: str | None = None,
        target_scale_type: str | None = None
    ) -> tuple[str, list[str], list[list[int]]]:
        """
        Transpose a knowledge-base progression so it locks onto the user's detected key.
        Keeps MIDI voicings in a warm mid-low range (MIDI 38..62).
        """
        if not target_root or target_root not in NOTE_NAMES:
            return kb_item["key_name"], list(kb_item["chord_names"]), [list(c) for c in kb_item["chord_midis"]]

        base_root = kb_item.get("base_root", "C")
        base_pc = NOTE_NAMES.index(base_root) if base_root in NOTE_NAMES else 0
        target_pc = NOTE_NAMES.index(target_root)

        shift = (target_pc - base_pc) % 12
        if shift > 6:
            shift -= 12

        transposed_names = [cls._transpose_chord_name(ch, shift) for ch in kb_item["chord_names"]]
        transposed_midis: list[list[int]] = []
        for triad in kb_item["chord_midis"]:
            shifted = [m + shift for m in triad]
            # Keep chords in comfortable warm accompaniment octave
            avg_m = sum(shifted) / len(shifted)
            if avg_m < 42:
                shifted = [m + 12 for m in shifted]
            elif avg_m > 58:
                shifted = [m - 12 for m in shifted]
            transposed_midis.append(shifted)

        scale_label = "Minor" if (target_scale_type or kb_item.get("scale_type")) == "minor" else "Major"
        new_key_name = f"{target_root} {scale_label}"
        return new_key_name, transposed_names, transposed_midis

    def retrieve_best_harmony(
        self,
        notes: list[PitchNote],
        top_k: int = 1,
        target_root: str | None = None,
        target_scale_type: str | None = None,
        emotion_mood: str | None = None
    ) -> list[HarmonyMatch]:
        """
        Query Vector DB + IJCAI 2023 Jaccard Scale Matching + Emotion Alignment,
        then transpose chords into the user's detected key signature.
        """
        contour = self.extract_melody_contour(notes)
        query_embedding = self._contour_to_embedding(contour)

        n_candidates = min(len(self.HARMONY_KNOWLEDGE_BASE), max(top_k, 5))
        results = self.collection.query(
            query_embeddings=[query_embedding],
            n_results=n_candidates
        )

        if not results or not results["ids"] or len(results["ids"][0]) == 0:
            return []

        note_pcs = set(n.pitch_midi % 12 for n in notes) if notes else {0, 4, 7}
        scored_matches: list[HarmonyMatch] = []

        for i in range(len(results["ids"][0])):
            item_id = results["ids"][0][i]
            dist = results["distances"][0][i] if "distances" in results and results["distances"] else 0.3
            vector_sim = max(0.1, min(1.0, 1.0 - float(dist) / 2.0))

            kb_item = next((item for item in self.HARMONY_KNOWLEDGE_BASE if item["id"] == item_id), None)
            if not kb_item:
                continue

            key_name, chord_names, chord_midis = self.transpose_to_key(
                kb_item, target_root=target_root, target_scale_type=target_scale_type
            )

            # IJCAI 2023 Sim_chord: Jaccard overlap between melody pitch classes and chord pitch classes
            chord_pcs = set(m % 12 for triad in chord_midis for m in triad)
            union_size = len(note_pcs | chord_pcs)
            jaccard_sim = len(note_pcs & chord_pcs) / union_size if union_size > 0 else 0.5

            # Emotion & Scale alignment bonus
            mood_bonus = 0.15 if (emotion_mood and emotion_mood in kb_item.get("mood_tags", [])) else 0.0
            scale_bonus = 0.12 if (target_scale_type and target_scale_type == kb_item.get("scale_type")) else 0.0

            combined_score = min(0.99, round(0.45 * vector_sim + 0.35 * jaccard_sim + mood_bonus + scale_bonus, 3))

            scored_matches.append(HarmonyMatch(
                genre=kb_item["genre"],
                key_name=key_name,
                chord_names=chord_names,
                chord_midis=chord_midis,
                similarity_score=combined_score,
                description=kb_item["description"]
            ))

        scored_matches.sort(key=lambda m: m.similarity_score, reverse=True)
        return scored_matches[:top_k]

    def build_chord_arpeggio_notes(
        self,
        harmony: HarmonyMatch,
        duration_sec: float,
        tempo_bpm: int = 120,
        style: str = "arpeggio"
    ) -> list[PitchNote]:
        """
        Generate rhythmic broken-chord arpeggios (IJCAI 2023 style) or warm pad chords.
        """
        if not harmony.chord_midis or duration_sec <= 0:
            return []

        chord_notes: list[PitchNote] = []
        num_chords = len(harmony.chord_midis)
        chord_duration = duration_sec / float(num_chords)
        beat_sec = 60.0 / max(60, min(180, tempo_bpm))
        arp_step = max(0.14, min(0.32, beat_sec / 2.0))  # Eighth-note arpeggio pulse

        for idx, chord_triad in enumerate(harmony.chord_midis):
            c_start = idx * chord_duration
            c_end = c_start + chord_duration

            if style == "pad":
                for midi_pitch in chord_triad:
                    chord_notes.append(PitchNote(
                        pitch_midi=midi_pitch,
                        pitch_name=PitchDetector.midi_to_note_name(midi_pitch),
                        frequency_hz=PitchDetector.midi_to_hz(midi_pitch),
                        start_time=c_start,
                        end_time=c_end,
                        velocity=0.45
                    ))
                continue

            # Soft sustained root pad underneath for lush fullness
            root_midi = chord_triad[0]
            chord_notes.append(PitchNote(
                pitch_midi=root_midi,
                pitch_name=PitchDetector.midi_to_note_name(root_midi),
                frequency_hz=PitchDetector.midi_to_hz(root_midi),
                start_time=c_start,
                end_time=c_end,
                velocity=0.35
            ))

            # Broken chord arpeggio pattern: 0 -> 1 -> 2 -> 1 (up & down)
            pattern = [chord_triad[i % len(chord_triad)] for i in range(len(chord_triad))]
            if len(pattern) >= 3:
                pattern = pattern + [pattern[-2]]

            t_cur = c_start
            step_idx = 0
            while t_cur < c_end - 0.05:
                midi_p = pattern[step_idx % len(pattern)] + 12  # Lift arpeggio 1 octave above bass
                note_end = min(c_end, t_cur + arp_step * 1.35)
                vel = 0.58 if step_idx % len(pattern) == 0 else 0.45
                chord_notes.append(PitchNote(
                    pitch_midi=midi_p,
                    pitch_name=PitchDetector.midi_to_note_name(midi_p),
                    frequency_hz=PitchDetector.midi_to_hz(midi_p),
                    start_time=t_cur,
                    end_time=note_end,
                    velocity=vel
                ))
                t_cur += arp_step
                step_idx += 1

        return chord_notes

    def build_bassline_notes(
        self,
        harmony: HarmonyMatch,
        duration_sec: float,
        tempo_bpm: int = 120
    ) -> list[PitchNote]:
        """Generate a rhythmic warm bassline following chord roots and fifths."""
        if not harmony.chord_midis or duration_sec <= 0:
            return []

        bass_notes: list[PitchNote] = []
        num_chords = len(harmony.chord_midis)
        chord_duration = duration_sec / float(num_chords)
        beat_sec = 60.0 / max(60, min(180, tempo_bpm))

        for idx, chord_triad in enumerate(harmony.chord_midis):
            c_start = idx * chord_duration
            c_end = c_start + chord_duration
            root_bass = chord_triad[0] - 12
            while root_bass < 33:
                root_bass += 12
            fifth_bass = root_bass + 7 if (root_bass + 7) <= 52 else root_bass

            # Play root on beats, alternating with fifth on off-beats
            t_cur = c_start
            beat_idx = 0
            while t_cur < c_end - 0.05:
                pitch_m = root_bass if beat_idx % 2 == 0 else fifth_bass
                n_end = min(c_end, t_cur + beat_sec * 0.9)
                bass_notes.append(PitchNote(
                    pitch_midi=pitch_m,
                    pitch_name=PitchDetector.midi_to_note_name(pitch_m),
                    frequency_hz=PitchDetector.midi_to_hz(pitch_m),
                    start_time=t_cur,
                    end_time=n_end,
                    velocity=0.72 if beat_idx == 0 else 0.58
                ))
                t_cur += beat_sec
                beat_idx += 1

        return bass_notes

    def generate_backing_band(
        self,
        harmony: HarmonyMatch,
        duration_sec: float,
        synth: MusicSynthesizer,
        instrument: str = "Acoustic Guitar",
        tempo_bpm: int = 120
    ) -> np.ndarray:
        """Synthesize rhythmic broken-chord accompaniment audio for the retrieved harmony."""
        backing_notes = self.build_chord_arpeggio_notes(
            harmony=harmony,
            duration_sec=duration_sec,
            tempo_bpm=tempo_bpm,
            style="arpeggio"
        )
        if not backing_notes:
            return np.zeros(int(max(1.0, duration_sec) * synth.sr), dtype=np.float32)

        return synth.synthesize_tune(backing_notes, instrument=instrument)
