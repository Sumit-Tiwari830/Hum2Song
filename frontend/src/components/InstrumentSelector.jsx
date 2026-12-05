import React from 'react';
import { Sliders, AudioWaveform, Piano, Zap, Guitar, Wind, Disc, Gamepad2, ArrowRight, Cpu, Layers } from 'lucide-react';

const INSTRUMENT_LIST = [
  { name: 'Grand Piano', desc: 'Acoustic Concert Grand', icon: Piano, color: 'from-amber-500/20 to-yellow-500/10 text-amber-400 border-amber-500/40 shadow-amber-500/10' },
  { name: 'Synth Lead', desc: 'Warm Detuned Sawtooth', icon: Zap, color: 'from-cyan-500/20 to-blue-500/10 text-cyan-400 border-cyan-500/40 shadow-cyan-500/10' },
  { name: 'Acoustic Guitar', desc: 'Warm Nylon Plucked', icon: Guitar, color: 'from-orange-500/20 to-amber-500/10 text-orange-400 border-orange-500/40 shadow-orange-500/10' },
  { name: 'Flute', desc: 'Soft Woodwind Vibrato', icon: Wind, color: 'from-emerald-500/20 to-teal-500/10 text-emerald-400 border-emerald-500/40 shadow-emerald-500/10' },
  { name: 'Strings', desc: 'Orchestral Ensemble', icon: Disc, color: 'from-purple-500/20 to-indigo-500/10 text-purple-400 border-purple-500/40 shadow-purple-500/10' },
  { name: '8-Bit Chiptune', desc: 'Retro Arcade Filtered', icon: Gamepad2, color: 'from-rose-500/20 to-pink-500/10 text-rose-400 border-rose-500/40 shadow-rose-500/10' },
];

const PITCH_MODELS = [
  { id: 'ensemble', label: 'Multi-Model Ensemble', sub: 'pYIN + YIN + CQT Fusion' },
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
    <div className="glass-panel rounded-3xl p-6 md:p-7 border border-white/10 shadow-2xl space-y-5">
      
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 shadow-inner">
            <Sliders className="w-5 h-5 stroke-[2.5]" />
          </div>
          <div>
            <h3 className="font-bold text-lg text-white">Multi-Model & Mixing Controls</h3>
            <p className="text-xs text-slate-400">Select Pitch AI Models, Lead Timbre, Chords & Drum Groove</p>
          </div>
        </div>
      </div>

      {/* Pitch AI Model Selector */}
      <div>
        <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center space-x-1.5">
          <Cpu className="w-3.5 h-3.5 text-cyan-400" />
          <span>Pitch Extraction AI Engine</span>
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {PITCH_MODELS.map((m) => {
            const active = pitchModel === m.id;
            return (
              <button
                key={m.id}
                onClick={() => onSelectPitchModel(m.id)}
                className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                  active
                    ? 'bg-cyan-500/15 border-cyan-400/50 text-cyan-300 shadow-md shadow-cyan-500/10'
                    : 'bg-slate-900/60 border-white/5 text-slate-400 hover:bg-slate-800/80'
                }`}
              >
                <p className="text-[11px] font-bold text-white truncate">{m.label}</p>
                <p className="text-[9px] text-slate-400 truncate mt-0.5">{m.sub}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Lead Instruments Grid */}
      <div>
        <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">Lead Melody Instrument</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {INSTRUMENT_LIST.map((inst) => {
            const IconComponent = inst.icon;
            const isSelected = selectedInstrument === inst.name;
            return (
              <button
                key={inst.name}
                onClick={() => onSelectInstrument(inst.name)}
                className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer relative overflow-hidden ${
                  isSelected
                    ? `bg-gradient-to-br ${inst.color} border-2 shadow-lg scale-[1.02]`
                    : 'bg-slate-900/60 hover:bg-slate-800/80 border-white/5 text-slate-400 hover:text-slate-200'
                }`}
              >
                <IconComponent className={`w-5 h-5 mb-1.5 ${isSelected ? 'text-current' : 'text-slate-500'}`} />
                <p className="text-xs font-bold tracking-tight text-white">{inst.name}</p>
                <p className="text-[10px] text-slate-400 font-medium truncate mt-0.5">{inst.desc}</p>

                {isSelected && (
                  <span className="absolute top-3 right-3 w-2 h-2 rounded-full bg-current"></span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Backing Chord Instrument & Drum Style */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="p-3 rounded-xl bg-slate-900/80 border border-white/10">
          <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Backing Chords / Arpeggio</label>
          <select
            value={chordInstrument}
            onChange={(e) => onSelectChordInstrument(e.target.value)}
            className="w-full bg-slate-950 text-xs font-semibold text-white rounded-lg px-2.5 py-2 border border-slate-800 focus:outline-none focus:border-indigo-400"
          >
            {CHORD_INSTRUMENTS.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        <div className="p-3 rounded-xl bg-slate-900/80 border border-white/10">
          <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Drum Groove Style</label>
          <select
            value={drumStyle}
            onChange={(e) => onSelectDrumStyle(e.target.value)}
            className="w-full bg-slate-950 text-xs font-semibold text-white rounded-lg px-2.5 py-2 border border-slate-800 focus:outline-none focus:border-amber-400"
          >
            {DRUM_STYLES.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </div>
      </div>

      {/* Toggles: RAG Multi-Track Band & Shimmer Harmony */}
      <div className="space-y-2.5">
        <div className="p-3.5 rounded-2xl bg-gradient-to-r from-slate-900/90 via-slate-900/80 to-indigo-950/40 border border-white/10 flex items-center justify-between shadow-md">
          <div className="flex items-center space-x-3">
            <div className="p-2 rounded-xl bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-white flex items-center space-x-2">
                <span>Multi-Track RAG Band Mix</span>
                <span className="px-2 py-0.5 text-[9px] font-extrabold rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/40">
                  Chords + Bass + Drums
                </span>
              </h4>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Key-transposed broken chords, bassline & BPM-synced drums
              </p>
            </div>
          </div>

          <button
            onClick={() => onToggleRag(!enableRagBacking)}
            className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ${
              enableRagBacking ? 'bg-indigo-500' : 'bg-slate-800'
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md transition duration-200 ${
                enableRagBacking ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        <div className="p-3 rounded-2xl bg-slate-900/70 border border-white/10 flex items-center justify-between">
          <div>
            <h4 className="text-xs font-bold text-white">Lush Octave Harmony & Studio Reverb</h4>
            <p className="text-[10px] text-slate-400">Smooths melody transitions with warm harmonic shimmer</p>
          </div>
          <button
            onClick={() => onToggleHarmonyLayer(!addHarmonyLayer)}
            className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ${
              addHarmonyLayer ? 'bg-cyan-500' : 'bg-slate-800'
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md transition duration-200 ${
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
        className={`w-full py-4 rounded-2xl font-extrabold text-sm tracking-wide transition-all duration-300 flex items-center justify-center space-x-2.5 shadow-2xl ${
          !hasAudio
            ? 'bg-slate-900/80 border border-white/5 text-slate-600 cursor-not-allowed'
            : isLoading
            ? 'bg-indigo-600/60 text-indigo-100 cursor-wait shadow-indigo-500/20 animate-pulse'
            : 'bg-gradient-to-r from-cyan-500 via-indigo-500 to-emerald-400 hover:from-cyan-400 hover:via-indigo-400 hover:to-emerald-300 text-slate-950 shadow-cyan-500/30 cursor-pointer transform hover:scale-[1.01]'
        }`}
      >
        {isLoading ? (
          <>
            <span className="w-5 h-5 rounded-full border-3 border-slate-950 border-t-transparent animate-spin"></span>
            <span>Running Multi-Model Ensemble & Mixing Stems...</span>
          </>
        ) : (
          <>
            <AudioWaveform className="w-5 h-5 stroke-[2.5]" />
            <span>Generate Multi-Track Song & Studio Mix</span>
            <ArrowRight className="w-4 h-4" />
          </>
        )}
      </button>
    </div>
  );
}
