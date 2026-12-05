import React, { useState, useEffect } from 'react';
import { Sliders, RefreshCw, Volume2, VolumeX, Download, AudioWaveform } from 'lucide-react';

const LEAD_INSTRUMENTS = ['Grand Piano', 'Synth Lead', 'Acoustic Guitar', 'Flute', 'Strings', '8-Bit Chiptune'];
const CHORD_INSTRUMENTS = ['Acoustic Guitar', 'Grand Piano', 'Strings', 'Warm Pad'];
const DRUM_STYLES = ['Auto (By Mood)', 'Pop Beat', 'Lo-Fi Chill', 'Rock Groove', 'Cinematic Pulse', 'Acoustic (No Drums)'];

export default function StemMixerCard({ mixSettings, stems, onRemix, isRemixing }) {
  const [leadVol, setLeadVol] = useState(0.88);
  const [chordsVol, setChordsVol] = useState(0.55);
  const [bassVol, setBassVol] = useState(0.60);
  const [drumsVol, setDrumsVol] = useState(0.52);
  const [vocalVol, setVocalVol] = useState(0.0);
  const [reverbAmount, setReverbAmount] = useState(0.28);

  const [leadInstrument, setLeadInstrument] = useState('Grand Piano');
  const [chordInstrument, setChordInstrument] = useState('Acoustic Guitar');
  const [drumStyle, setDrumStyle] = useState('Pop Beat');
  const [addHarmonyLayer, setAddHarmonyLayer] = useState(true);

  useEffect(() => {
    if (mixSettings) {
      setLeadVol(mixSettings.lead_vol ?? 0.88);
      setChordsVol(mixSettings.chords_vol ?? 0.55);
      setBassVol(mixSettings.bass_vol ?? 0.60);
      setDrumsVol(mixSettings.drums_vol ?? 0.52);
      setVocalVol(mixSettings.vocal_vol ?? 0.0);
      setReverbAmount(mixSettings.reverb_amount ?? 0.28);
      setLeadInstrument(mixSettings.lead_instrument || 'Grand Piano');
      setChordInstrument(mixSettings.chord_instrument || 'Acoustic Guitar');
      setDrumStyle(mixSettings.drum_style || 'Pop Beat');
      setAddHarmonyLayer(mixSettings.add_harmony_layer ?? true);
    }
  }, [mixSettings]);

  if (!mixSettings || !stems) return null;

  const handleApplyMix = () => {
    onRemix({
      lead_instrument: leadInstrument,
      chord_instrument: chordInstrument,
      drum_style: drumStyle,
      lead_vol: leadVol,
      chords_vol: chordsVol,
      bass_vol: bassVol,
      drums_vol: drumsVol,
      vocal_vol: vocalVol,
      reverb_amount: reverbAmount,
      add_harmony_layer: addHarmonyLayer,
    });
  };

  const applyPreset = (preset) => {
    if (preset === 'full_band') {
      setLeadVol(0.88); setChordsVol(0.58); setBassVol(0.62); setDrumsVol(0.55); setVocalVol(0.0); setReverbAmount(0.28);
      setDrumStyle('Pop Beat'); setAddHarmonyLayer(true);
    } else if (preset === 'lofi_chill') {
      setLeadVol(0.82); setChordsVol(0.62); setBassVol(0.65); setDrumsVol(0.45); setVocalVol(0.15); setReverbAmount(0.42);
      setLeadInstrument('Grand Piano'); setChordInstrument('Warm Pad'); setDrumStyle('Lo-Fi Chill'); setAddHarmonyLayer(true);
    } else if (preset === 'acoustic') {
      setLeadVol(0.90); setChordsVol(0.65); setBassVol(0.45); setDrumsVol(0.0); setVocalVol(0.20); setReverbAmount(0.32);
      setLeadInstrument('Flute'); setChordInstrument('Acoustic Guitar'); setDrumStyle('Acoustic (No Drums)'); setAddHarmonyLayer(false);
    } else if (preset === 'vocal_blend') {
      setLeadVol(0.75); setChordsVol(0.55); setBassVol(0.58); setDrumsVol(0.50); setVocalVol(0.45); setReverbAmount(0.35);
      setAddHarmonyLayer(true);
    }
  };

  const channels = [
    { label: '🎹 Lead Melody', val: leadVol, setVal: setLeadVol, url: stems.lead_url, accent: 'accent-sky-600 dark:accent-cyan-400' },
    { label: '🎸 Chords & Arpeggio', val: chordsVol, setVal: setChordsVol, url: stems.chords_url, accent: 'accent-indigo-600 dark:accent-indigo-400' },
    { label: '🔊 Warm Bassline', val: bassVol, setVal: setBassVol, url: stems.bass_url, accent: 'accent-emerald-600 dark:accent-emerald-400' },
    { label: '🥁 Drum Groove', val: drumsVol, setVal: setDrumsVol, url: stems.drums_url, accent: 'accent-amber-600 dark:accent-amber-400' },
    { label: '🎤 Original Hum Blend', val: vocalVol, setVal: setVocalVol, url: stems.vocal_url, accent: 'accent-rose-600 dark:accent-rose-400' },
  ];

  return (
    <div className="glass-card rounded-2xl p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <h3 className="font-bold text-slate-900 dark:text-white flex items-center space-x-2">
            <Sliders className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <span>Multi-Track Stem Mixer & Mastering Studio</span>
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Balance individual stems, swap backing instruments, adjust studio reverb & re-render master
          </p>
        </div>

        {/* Quick Mix Presets */}
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'full_band', label: 'Full Band' },
            { id: 'lofi_chill', label: 'Lo-Fi Chill' },
            { id: 'acoustic', label: 'Acoustic' },
            { id: 'vocal_blend', label: 'Blend My Voice' },
          ].map((p) => (
            <button
              key={p.id}
              onClick={() => applyPreset(p.id)}
              className="px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 cursor-pointer transition"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Instrument & Groove Swappers */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
        <div className="p-3 rounded-xl studio-inset">
          <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Lead Instrument</label>
          <select
            value={leadInstrument}
            onChange={(e) => setLeadInstrument(e.target.value)}
            className="w-full bg-white dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white rounded-lg px-2.5 py-2 border border-slate-300 dark:border-slate-700 focus:outline-none focus:border-sky-500 dark:focus:border-cyan-400"
          >
            {LEAD_INSTRUMENTS.map((i) => <option key={i} value={i}>{i}</option>)}
          </select>
        </div>

        <div className="p-3 rounded-xl studio-inset">
          <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Chords / Arpeggio</label>
          <select
            value={chordInstrument}
            onChange={(e) => setChordInstrument(e.target.value)}
            className="w-full bg-white dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white rounded-lg px-2.5 py-2 border border-slate-300 dark:border-slate-700 focus:outline-none focus:border-indigo-500 dark:focus:border-indigo-400"
          >
            {CHORD_INSTRUMENTS.map((i) => <option key={i} value={i}>{i}</option>)}
          </select>
        </div>

        <div className="p-3 rounded-xl studio-inset">
          <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Drum Groove</label>
          <select
            value={drumStyle}
            onChange={(e) => setDrumStyle(e.target.value)}
            className="w-full bg-white dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white rounded-lg px-2.5 py-2 border border-slate-300 dark:border-slate-700 focus:outline-none focus:border-amber-500 dark:focus:border-amber-400"
          >
            {DRUM_STYLES.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </div>
      </div>

      {/* Stem Fader Sliders */}
      <div className="space-y-2.5 mb-5">
        {channels.map((ch) => (
          <div key={ch.label} className="p-3 rounded-xl studio-inset flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="sm:w-44 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200">{ch.label}</span>
              <button
                onClick={() => ch.setVal(ch.val > 0 ? 0.0 : 0.7)}
                className="p-1 rounded-md hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 cursor-pointer"
                title={ch.val > 0 ? 'Mute Stem' : 'Unmute Stem'}
              >
                {ch.val > 0 ? <Volume2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> : <VolumeX className="w-3.5 h-3.5 text-rose-500 dark:text-rose-400" />}
              </button>
            </div>

            <div className="flex-1 flex items-center space-x-3">
              <input
                type="range"
                min="0"
                max="1.2"
                step="0.05"
                value={ch.val}
                onChange={(e) => ch.setVal(parseFloat(e.target.value))}
                className={`w-full cursor-pointer ${ch.accent}`}
              />
              <span className="w-12 text-right font-mono text-xs font-bold text-slate-700 dark:text-slate-300">
                {Math.round(ch.val * 100)}%
              </span>
            </div>

            {ch.url && (
              <a
                href={ch.url}
                download
                className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700 flex items-center space-x-1 self-start sm:self-auto"
                title="Download isolated stem WAV"
              >
                <Download className="w-3 h-3" />
                <span>Stem</span>
              </a>
            )}
          </div>
        ))}

        {/* Studio Reverb & Shimmer Harmony Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="p-3 rounded-xl studio-inset flex items-center space-x-3">
            <span className="text-xs font-bold text-indigo-700 dark:text-indigo-300 whitespace-nowrap">Studio Reverb</span>
            <input
              type="range"
              min="0"
              max="0.7"
              step="0.05"
              value={reverbAmount}
              onChange={(e) => setReverbAmount(parseFloat(e.target.value))}
              className="w-full accent-indigo-600 dark:accent-indigo-400 cursor-pointer"
            />
            <span className="w-10 text-right font-mono text-xs font-bold text-slate-700 dark:text-slate-300">
              {Math.round(reverbAmount * 100)}%
            </span>
          </div>

          <button
            onClick={() => setAddHarmonyLayer(!addHarmonyLayer)}
            className={`p-3 rounded-xl border text-xs font-bold flex items-center justify-between cursor-pointer transition ${
              addHarmonyLayer
                ? 'bg-sky-50 border-sky-300 text-sky-800 dark:bg-cyan-500/10 dark:border-cyan-500/30 dark:text-cyan-300'
                : 'studio-inset text-slate-500 dark:text-slate-400'
            }`}
          >
            <span className="flex items-center space-x-1.5">
              <AudioWaveform className="w-4 h-4" />
              <span>Octave Shimmer Harmony Layer</span>
            </span>
            <span>{addHarmonyLayer ? 'ON' : 'OFF'}</span>
          </button>
        </div>
      </div>

      {/* Apply Custom Mix Button */}
      <button
        onClick={handleApplyMix}
        disabled={isRemixing}
        className={`w-full py-3 rounded-xl font-bold text-sm flex items-center justify-center space-x-2 transition shadow-sm cursor-pointer ${
          isRemixing
            ? 'bg-indigo-600/60 text-white cursor-wait'
            : 'bg-indigo-600 hover:bg-indigo-500 text-white'
        }`}
      >
        <RefreshCw className={`w-4 h-4 ${isRemixing ? 'animate-spin' : ''}`} />
        <span>{isRemixing ? 'Re-Mixing & Mastering Stems...' : 'Apply Custom Mix & Update Master Audio'}</span>
      </button>
    </div>
  );
}
