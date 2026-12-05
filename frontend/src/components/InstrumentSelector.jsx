import React from 'react';
import { Sliders, AudioWaveform, Piano, Zap, Guitar, Wind, Disc, Gamepad2, ArrowRight, Cpu, Layers } from 'lucide-react';

const INSTRUMENT_LIST = [
  { name: 'Grand Piano', desc: 'Acoustic Concert Grand', icon: Piano, activeColor: 'border-amber-500 bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-400/60' },
  { name: 'Synth Lead', desc: 'Warm Detuned Sawtooth', icon: Zap, activeColor: 'border-sky-500 bg-sky-50 text-sky-800 dark:bg-cyan-500/15 dark:text-cyan-300 dark:border-cyan-400/60' },
  { name: 'Acoustic Guitar', desc: 'Warm Nylon Plucked', icon: Guitar, activeColor: 'border-orange-500 bg-orange-50 text-orange-800 dark:bg-orange-500/15 dark:text-orange-300 dark:border-orange-400/60' },
  { name: 'Flute', desc: 'Soft Woodwind Vibrato', icon: Wind, activeColor: 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-400/60' },
  { name: 'Strings', desc: 'Orchestral Ensemble', icon: Disc, activeColor: 'border-indigo-500 bg-indigo-50 text-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-400/60' },
  { name: '8-Bit Chiptune', desc: 'Retro Arcade Filtered', icon: Gamepad2, activeColor: 'border-rose-500 bg-rose-50 text-rose-800 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-400/60' },
];

const PITCH_MODELS = [
  { id: 'ensemble', label: '4-Model Ensemble', sub: 'BasicPitch + pYIN + YIN + CQT' },
  { id: 'basic_pitch', label: 'Basic Pitch CNN', sub: 'Spotify Neural ONNX' },
  { id: 'pyin', label: 'pYIN', sub: 'Probabilistic YIN' },
  { id: 'yin', label: 'YIN', sub: 'Autocorrelation' },
  { id: 'cqt', label: 'CQT Spectral', sub: 'IJCAI 2023 CQT' },
];

const CHORD_INSTRUMENTS = ['Acoustic Guitar', 'Grand Piano', 'Strings', 'Warm Pad'];
const DRUM_STYLES = ['Auto (By Mood)', 'Pop Beat', 'Lo-Fi Chill', 'Rock Groove', 'Cinematic Pulse', 'Acoustic (No Drums)'];

export default function InstrumentSelector({
  selectedInstrument,
  onSelectInstrument,
  pitchModel,
  onSelectPitchModel,
  chordInstrument,
  onSelectChordInstrument,
  drumStyle,
  onSelectDrumStyle,
  enableRagBacking,
  onToggleRag,
  addHarmonyLayer,
  onToggleHarmonyLayer,
  onGenerate,
  isLoading,
  hasAudio
}) {
  return (
    <div className="glass-panel rounded-3xl p-6 md:p-7 space-y-5">
      
      {/* Header */}
      <div className="flex items-center space-x-3">
        <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-500/20">
          <Sliders className="w-5 h-5 stroke-[2.2]" />
        </div>
        <div>
          <h3 className="font-bold text-lg text-slate-900 dark:text-white">Multi-Model & Mixing Controls</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">Select Pitch AI Model, Lead Timbre, Chords & Drum Groove</p>
        </div>
      </div>

      {/* Pitch AI Model Selector */}
      <div>
        <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2 flex items-center space-x-1.5">
          <Cpu className="w-3.5 h-3.5 text-sky-600 dark:text-cyan-400" />
          <span>Pitch Extraction AI Engine</span>
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {PITCH_MODELS.map((m) => {
            const active = pitchModel === m.id;
            return (
              <button
                key={m.id}
                onClick={() => onSelectPitchModel(m.id)}
                className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                  active
                    ? 'bg-sky-50 border-sky-500 text-sky-900 dark:bg-cyan-500/15 dark:border-cyan-400/60 dark:text-cyan-200 shadow-sm'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100 dark:bg-slate-900/60 dark:border-white/5 dark:text-slate-400 dark:hover:bg-slate-800/80'
                }`}
              >
                <p className="text-[11px] font-bold text-slate-900 dark:text-white truncate">{m.label}</p>
                <p className="text-[9px] text-slate-500 dark:text-slate-400 truncate mt-0.5">{m.sub}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Lead Instruments Grid */}
      <div>
        <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Lead Melody Instrument</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {INSTRUMENT_LIST.map((inst) => {
            const IconComponent = inst.icon;
            const isSelected = selectedInstrument === inst.name;
            return (
              <button
                key={inst.name}
                onClick={() => onSelectInstrument(inst.name)}
                className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer relative ${
                  isSelected
                    ? `${inst.activeColor} border-2 shadow-sm`
                    : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-600 dark:bg-slate-900/60 dark:hover:bg-slate-800/80 dark:border-white/5 dark:text-slate-400'
                }`}
              >
                <IconComponent className={`w-5 h-5 mb-1.5 ${isSelected ? 'text-current' : 'text-slate-400 dark:text-slate-500'}`} />
                <p className="text-xs font-bold tracking-tight text-slate-900 dark:text-white">{inst.name}</p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium truncate mt-0.5">{inst.desc}</p>
                {isSelected && <span className="absolute top-3 right-3 w-2 h-2 rounded-full bg-current" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Backing Chord Instrument & Drum Style */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="p-3 rounded-xl studio-inset">
          <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Backing Chords / Arpeggio</label>
          <select
            value={chordInstrument}
            onChange={(e) => onSelectChordInstrument(e.target.value)}
            className="w-full bg-white dark:bg-slate-950 text-xs font-semibold text-slate-900 dark:text-white rounded-lg px-2.5 py-2 border border-slate-300 dark:border-slate-800 focus:outline-none focus:border-sky-500 dark:focus:border-cyan-400"
          >
            {CHORD_INSTRUMENTS.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        <div className="p-3 rounded-xl studio-inset">
          <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Drum Groove Style</label>
          <select
            value={drumStyle}
            onChange={(e) => onSelectDrumStyle(e.target.value)}
            className="w-full bg-white dark:bg-slate-950 text-xs font-semibold text-slate-900 dark:text-white rounded-lg px-2.5 py-2 border border-slate-300 dark:border-slate-800 focus:outline-none focus:border-amber-500 dark:focus:border-amber-400"
          >
            {DRUM_STYLES.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </div>
      </div>

      {/* Toggles */}
      <div className="space-y-2.5">
        <div className="p-3.5 rounded-2xl studio-inset flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/30">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-900 dark:text-white flex items-center space-x-2">
                <span>Multi-Track RAG Band Mix</span>
                <span className="px-2 py-0.5 text-[9px] font-bold rounded-full bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                  Chords + Bass + Drums
                </span>
              </h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Key-transposed broken chords, bassline & BPM-synced drums
              </p>
            </div>
          </div>

          <button
            onClick={() => onToggleRag(!enableRagBacking)}
            className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
              enableRagBacking ? 'bg-indigo-600 dark:bg-indigo-500' : 'bg-slate-300 dark:bg-slate-700'
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                enableRagBacking ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        <div className="p-3 rounded-2xl studio-inset flex items-center justify-between">
          <div>
            <h4 className="text-xs font-bold text-slate-900 dark:text-white">Lush Octave Harmony & Studio Reverb</h4>
            <p className="text-[10px] text-slate-500 dark:text-slate-400">Smooths melody transitions with warm harmonic shimmer</p>
          </div>
          <button
            onClick={() => onToggleHarmonyLayer(!addHarmonyLayer)}
            className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
              addHarmonyLayer ? 'bg-sky-600 dark:bg-cyan-500' : 'bg-slate-300 dark:bg-slate-700'
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                addHarmonyLayer ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </div>

      {/* Primary Action Button */}
      <button
        onClick={onGenerate}
        disabled={!hasAudio || isLoading}
        className={`w-full py-4 rounded-2xl font-bold text-sm tracking-wide transition flex items-center justify-center space-x-2.5 shadow-md ${
          !hasAudio
            ? 'bg-slate-100 dark:bg-slate-900/80 border border-slate-200 dark:border-white/5 text-slate-400 dark:text-slate-600 cursor-not-allowed'
            : isLoading
            ? 'bg-sky-600/80 text-white cursor-wait animate-pulse'
            : 'bg-slate-900 hover:bg-slate-800 dark:bg-cyan-500 dark:hover:bg-cyan-400 text-white dark:text-slate-950 cursor-pointer'
        }`}
      >
        {isLoading ? (
          <>
            <span className="w-5 h-5 rounded-full border-2 border-white dark:border-slate-950 border-t-transparent animate-spin"></span>
            <span>Running Multi-Model Ensemble & Mixing Stems...</span>
          </>
        ) : (
          <>
            <AudioWaveform className="w-5 h-5 stroke-[2.2]" />
            <span>Generate Multi-Track Song & Studio Mix</span>
            <ArrowRight className="w-4 h-4" />
          </>
        )}
      </button>
    </div>
  );
}
