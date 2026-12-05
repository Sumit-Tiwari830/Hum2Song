"""
Expressive Synthesizer & Multi-Track MIDI Module for Hum2Tune / Hum2Song AI.

Provides warm, musically filtered multi-instrument audio synthesis
(Grand Piano, Synth Lead, Acoustic Guitar, Flute, Strings, 8-Bit Chiptune, Warm Bass, Warm Pad)
with ADSR envelopes, low-pass acoustic warmth, and single/multi-track MIDI export.
"""

import os
import numpy as np
import scipy.signal
import soundfile as sf
import pretty_midi

from src.pitch_detector import PitchNote


class MusicSynthesizer:
    """Synthesizes musical notes into warm multi-instrument audio tracks and MIDI files."""

    INSTRUMENTS = ["Grand Piano", "Synth Lead", "Acoustic Guitar", "Flute", "Strings", "8-Bit Chiptune"]

    MIDI_PROGRAM_MAP = {
        "Grand Piano": "Acoustic Grand Piano",
        "Synth Lead": "Lead 2 (sawtooth)",
        "Acoustic Guitar": "Acoustic Guitar (nylon)",
        "Flute": "Flute",
        "Strings": "String Ensemble 1",
        "8-Bit Chiptune": "Lead 1 (square)",
        "Warm Bass": "Electric Bass (finger)",
        "Warm Pad": "Pad 2 (warm)"
    }

    def __init__(self, sample_rate: int = 22050):
        self.sr = sample_rate

    def _lowpass_filter(self, signal: np.ndarray, cutoff_hz: float, order: int = 2) -> np.ndarray:
        """Apply a Butterworth low-pass filter to remove harsh digital aliasing."""
        if len(signal) < 16:
            return signal
        nyq = 0.5 * self.sr
        norm_cutoff = min(0.95, max(0.02, cutoff_hz / nyq))
        b, a = scipy.signal.butter(order, norm_cutoff, btype="low")
        return scipy.signal.lfilter(b, a, signal).astype(np.float32)

    @staticmethod
    def generate_adsr_envelope(
        n_samples: int,
        sr: int,
        attack_sec: float = 0.01,
        decay_sec: float = 0.05,
        sustain_level: float = 0.7,
        release_sec: float = 0.05
    ) -> np.ndarray:
        """Generate Attack-Decay-Sustain-Release (ADSR) amplitude envelope."""
        envelope = np.zeros(n_samples, dtype=np.float32)
        if n_samples == 0:
            return envelope

        a_samples = int(attack_sec * sr)
        d_samples = int(decay_sec * sr)
        r_samples = int(release_sec * sr)

        a_samples = min(a_samples, n_samples)
        d_samples = min(d_samples, max(0, n_samples - a_samples))
        r_samples = min(r_samples, max(0, n_samples - a_samples - d_samples))
        s_samples = max(0, n_samples - a_samples - d_samples - r_samples)

        curr = 0
        if a_samples > 0:
            envelope[curr:curr + a_samples] = np.linspace(0.0, 1.0, a_samples)
            curr += a_samples
        if d_samples > 0:
            envelope[curr:curr + d_samples] = np.linspace(1.0, sustain_level, d_samples)
            curr += d_samples
        if s_samples > 0:
            envelope[curr:curr + s_samples] = sustain_level
            curr += s_samples
        if r_samples > 0:
            envelope[curr:curr + r_samples] = np.linspace(sustain_level, 0.0, r_samples)

        return envelope

    def generate_note_waveform(
        self,
        freq_hz: float,
        duration_sec: float,
        instrument: str = "Grand Piano"
    ) -> np.ndarray:
        """Synthesize warm, filtered waveform for a single note frequency and instrument timbre."""
        n_samples = int(duration_sec * self.sr)
        if n_samples <= 0 or freq_hz <= 0:
            return np.zeros(0, dtype=np.float32)

        t = np.linspace(0, duration_sec, n_samples, endpoint=False)

        if instrument == "8-Bit Chiptune":
            raw_wave = scipy.signal.square(2 * np.pi * freq_hz * t)
            raw_wave = self._lowpass_filter(raw_wave, min(4200.0, freq_hz * 6.0))
            adsr = self.generate_adsr_envelope(n_samples, self.sr, 0.006, 0.03, 0.65, 0.02)

        elif instrument == "Synth Lead":
            # Dual slightly detuned sawtooth + warm sub-octave
            saw1 = scipy.signal.sawtooth(2 * np.pi * freq_hz * t)
            saw2 = scipy.signal.sawtooth(2 * np.pi * (freq_hz * 1.004) * t)
            sub = 0.45 * np.sin(2 * np.pi * (freq_hz / 2.0) * t)
            raw_wave = 0.5 * (saw1 + saw2) + sub
            raw_wave = self._lowpass_filter(raw_wave, min(3800.0, freq_hz * 5.0))
            adsr = self.generate_adsr_envelope(n_samples, self.sr, 0.015, 0.08, 0.72, 0.08)

        elif instrument == "Flute":
            # Delayed gentle vibrato + breathy 2nd harmonic
            vib_depth = np.clip(t / 0.25, 0.0, 1.0) * 2.5
            vibrato = vib_depth * np.sin(2 * np.pi * 5.2 * t)
            fund = np.sin(2 * np.pi * (freq_hz + vibrato) * t)
            air = 0.15 * np.sin(2 * np.pi * 2.0 * (freq_hz + vibrato) * t)
            raw_wave = fund + air
            adsr = self.generate_adsr_envelope(n_samples, self.sr, 0.06, 0.10, 0.85, 0.10)

        elif instrument == "Acoustic Guitar":
            # Plucked natural harmonic decay (higher harmonics decay faster)
            decay_env = np.exp(-3.2 * t)
            fund = np.sin(2 * np.pi * freq_hz * t)
            h2 = 0.45 * np.exp(-5.0 * t) * np.sin(2 * np.pi * 2 * freq_hz * t)
            h3 = 0.22 * np.exp(-8.0 * t) * np.sin(2 * np.pi * 3 * freq_hz * t)
            h4 = 0.10 * np.exp(-12.0 * t) * np.sin(2 * np.pi * 4 * freq_hz * t)
            raw_wave = (fund + h2 + h3 + h4) * (0.45 + 0.55 * decay_env)
            adsr = self.generate_adsr_envelope(n_samples, self.sr, 0.005, 0.18, 0.35, 0.08)

        elif instrument == "Strings":
            # Lush detuned string ensemble filtered for warmth
            w1 = scipy.signal.sawtooth(2 * np.pi * (freq_hz * 0.996) * t)
            w2 = scipy.signal.sawtooth(2 * np.pi * freq_hz * t)
            w3 = scipy.signal.sawtooth(2 * np.pi * (freq_hz * 1.004) * t)
            raw_wave = (w1 + w2 + w3) / 3.0
            raw_wave = self._lowpass_filter(raw_wave, min(2600.0, freq_hz * 4.5))
            adsr = self.generate_adsr_envelope(n_samples, self.sr, 0.12, 0.12, 0.88, 0.18)

        elif instrument == "Warm Bass":
            # Deep fundamental + warm 2nd harmonic punch
            fund = np.sin(2 * np.pi * freq_hz * t)
            h2 = 0.35 * np.exp(-4.5 * t) * np.sin(2 * np.pi * 2 * freq_hz * t)
            h3 = 0.12 * np.exp(-8.0 * t) * np.sin(2 * np.pi * 3 * freq_hz * t)
            raw_wave = self._lowpass_filter(fund + h2 + h3, 650.0)
            adsr = self.generate_adsr_envelope(n_samples, self.sr, 0.008, 0.12, 0.65, 0.06)

        elif instrument == "Warm Pad":
            s1 = np.sin(2 * np.pi * (freq_hz * 0.998) * t)
            s2 = np.sin(2 * np.pi * (freq_hz * 1.002) * t)
            s3 = 0.25 * np.sin(2 * np.pi * 2.0 * freq_hz * t)
            raw_wave = 0.5 * (s1 + s2) + s3
            adsr = self.generate_adsr_envelope(n_samples, self.sr, 0.18, 0.15, 0.85, 0.22)

        else:  # Grand Piano (Default)
            # Warm acoustic piano overtones with natural string damping
            fund = np.sin(2 * np.pi * freq_hz * t)
            h2 = 0.45 * np.exp(-2.5 * t) * np.sin(2 * np.pi * 2 * freq_hz * t)
            h3 = 0.20 * np.exp(-4.5 * t) * np.sin(2 * np.pi * 3 * freq_hz * t)
            h4 = 0.08 * np.exp(-7.0 * t) * np.sin(2 * np.pi * 4 * freq_hz * t)
            raw_wave = (fund + h2 + h3 + h4) * np.exp(-1.1 * t)
            raw_wave = self._lowpass_filter(raw_wave, min(4500.0, freq_hz * 7.0))
            adsr = self.generate_adsr_envelope(n_samples, self.sr, 0.008, 0.14, 0.55, 0.12)

        synthesized = raw_wave * adsr
        return synthesized.astype(np.float32)

    def synthesize_tune(
        self,
        notes: list[PitchNote],
        instrument: str = "Grand Piano",
        output_path: str = None,
        add_harmony_layer: bool = False
    ) -> np.ndarray:
        """Render list of PitchNotes into a smooth, normalized audio waveform."""
        if not notes:
            return np.zeros(self.sr, dtype=np.float32)

        max_end_time = max(n.end_time for n in notes) + 0.6
        total_samples = int(max_end_time * self.sr)
        audio_buffer = np.zeros(total_samples, dtype=np.float32)

        for note in notes:
            # Slight legato tail (+0.04s) for smoother melodic flow
            render_dur = note.duration + 0.04
            note_audio = self.generate_note_waveform(
                freq_hz=note.frequency_hz,
                duration_sec=render_dur,
                instrument=instrument
            )
            start_sample = max(0, int(note.start_time * self.sr))
            end_sample = start_sample + len(note_audio)

            if end_sample > total_samples:
                audio_buffer = np.pad(audio_buffer, (0, end_sample - total_samples))
                total_samples = len(audio_buffer)

            audio_buffer[start_sample:end_sample] += note_audio * note.velocity

            # Optional subtle octave-up shimmer for richer lead melody
            if add_harmony_layer and note.pitch_midi <= 76:
                shimmer = self.generate_note_waveform(
                    freq_hz=note.frequency_hz * 2.0,
                    duration_sec=render_dur,
                    instrument="Warm Pad"
                )
                audio_buffer[start_sample:start_sample + len(shimmer)] += shimmer * (note.velocity * 0.18)

        peak = np.max(np.abs(audio_buffer))
        if peak > 0:
            audio_buffer = (audio_buffer / peak) * 0.85

        if output_path:
            os.makedirs(os.path.dirname(output_path), exist_ok=True)
            sf.write(output_path, audio_buffer, self.sr)

        return audio_buffer

    def export_midi(self, notes: list[PitchNote], output_path: str, bpm: int = 120) -> str:
        """Export list of PitchNotes as a standard downloadable single-track .mid MIDI file."""
        midi_data = pretty_midi.PrettyMIDI(initial_tempo=bpm)
        instrument_program = pretty_midi.instrument_name_to_program("Acoustic Grand Piano")
        midi_instrument = pretty_midi.Instrument(program=instrument_program, name="Lead Melody")

        for note in notes:
            pm_note = pretty_midi.Note(
                velocity=int(np.clip(note.velocity * 127, 20, 127)),
                pitch=int(np.clip(note.pitch_midi, 0, 127)),
                start=max(0.0, note.start_time),
                end=max(note.start_time + 0.05, note.end_time)
            )
            midi_instrument.notes.append(pm_note)

        midi_data.instruments.append(midi_instrument)
        os.makedirs(os.path.dirname(output_path), exist_ok=True)
        midi_data.write(output_path)
        return output_path

    def export_multitrack_midi(
        self,
        lead_notes: list[PitchNote],
        chord_notes: list[PitchNote],
        bass_notes: list[PitchNote],
        output_path: str,
        bpm: int = 120,
        lead_instrument: str = "Grand Piano",
        chord_instrument: str = "Acoustic Guitar"
    ) -> str:
        """Export full multi-track arrangement (Lead + Chords + Bass) as a single .mid file."""
        midi_data = pretty_midi.PrettyMIDI(initial_tempo=bpm)

        def build_track(track_notes: list[PitchNote], prog_name: str, track_name: str) -> pretty_midi.Instrument:
            try:
                prog = pretty_midi.instrument_name_to_program(prog_name)
            except Exception:
                prog = 0
            inst = pretty_midi.Instrument(program=prog, name=track_name)
            for n in track_notes:
                inst.notes.append(pretty_midi.Note(
                    velocity=int(np.clip(n.velocity * 127, 20, 127)),
                    pitch=int(np.clip(n.pitch_midi, 0, 127)),
                    start=max(0.0, n.start_time),
                    end=max(n.start_time + 0.05, n.end_time)
                ))
            return inst

        lead_prog = self.MIDI_PROGRAM_MAP.get(lead_instrument, "Acoustic Grand Piano")
        chord_prog = self.MIDI_PROGRAM_MAP.get(chord_instrument, "Acoustic Guitar (nylon)")

        midi_data.instruments.append(build_track(lead_notes, lead_prog, "Lead Melody"))
        if chord_notes:
            midi_data.instruments.append(build_track(chord_notes, chord_prog, "Chords & Arpeggio"))
        if bass_notes:
            midi_data.instruments.append(build_track(bass_notes, "Electric Bass (finger)", "Bassline"))

        os.makedirs(os.path.dirname(output_path), exist_ok=True)
        midi_data.write(output_path)
        return output_path
