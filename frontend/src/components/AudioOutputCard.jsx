import React from 'react';
import { Volume2, Download, Music, Disc, Layers } from 'lucide-react';

export default function AudioOutputCard({ audioUrl, midiUrl, multitrackMidiUrl, originalAudioUrl, instrument, mixSettings }) {
  if (!audioUrl) return null;

  return (
    <div className="glass-card rounded-2xl p-6 border border-slate-800 shadow-xl bg-gradient-to-br from-slate-900 via-slate-900/90 to-cyan-950/20">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <h3 className="font-semibold text-white flex items-center space-x-2">
          <Volume2 className="w-5 h-5 text-cyan-400" />
          <span>Master Studio Mix & Downloads</span>
        </h3>
        <div className="flex items-center space-x-2">
          {mixSettings?.drum_style && (
            <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/20">
              🥁 {mixSettings.drum_style}
            </span>
          )}
          <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 flex items-center space-x-1.5">
            <Disc className="w-3.5 h-3.5 animate-spin" />
            <span>{mixSettings?.lead_instrument || instrument || 'Grand Piano'}</span>
          </span>
        </div>
      </div>

      {/* Animated Equalizer Wave Animation */}
      <div className="p-4 rounded-xl bg-slate-950/90 border border-slate-800 mb-5 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="p-2 rounded-lg bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
            <Music className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-white">Mastered Stereo Multi-Track Mix</p>
            <p className="text-xs text-slate-400">
              Lead ({mixSettings?.lead_instrument || instrument}) + {mixSettings?.chord_instrument || 'Chords'} + Bass + Drums + Studio Reverb
            </p>
          </div>
        </div>

        <div className="flex items-end space-x-1 h-7">
          <div className="w-1.5 bg-cyan-400 rounded-full animate-eq-1"></div>
          <div className="w-1.5 bg-emerald-400 rounded-full animate-eq-2"></div>
          <div className="w-1.5 bg-indigo-400 rounded-full animate-eq-3"></div>
          <div className="w-1.5 bg-cyan-400 rounded-full animate-eq-4"></div>
          <div className="w-1.5 bg-emerald-400 rounded-full animate-eq-1"></div>
        </div>
      </div>

      {/* Dual Audio Player Controls */}
      <div className="space-y-3 mb-5">
        <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800">
          <label className="block text-xs font-semibold text-slate-300 mb-2">🎧 Master Mixed Song (Stereo WAV)</label>
          <audio key={audioUrl} controls src={audioUrl} className="w-full h-10 rounded-lg bg-slate-950" />
        </div>

        {originalAudioUrl && (
          <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800/80">
            <label className="block text-xs font-medium text-slate-400 mb-2">🎤 Original Raw Humming Recording</label>
            <audio controls src={originalAudioUrl} className="w-full h-10 rounded-lg bg-slate-950" />
          </div>
        )}
      </div>

      {/* Download Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <a
          href={audioUrl}
          download="hum2tune_master_mix.wav"
          className="flex items-center justify-center space-x-2 px-4 py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm transition shadow-lg shadow-cyan-500/20"
        >
          <Download className="w-4 h-4" />
          <span>Master Mix (.wav)</span>
        </a>

        {multitrackMidiUrl && (
          <a
            href={multitrackMidiUrl}
            download="hum2tune_full_band.mid"
            className="flex items-center justify-center space-x-2 px-4 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm transition shadow-lg shadow-indigo-600/30"
          >
            <Layers className="w-4 h-4" />
            <span>Multi-Track MIDI</span>
          </a>
        )}

        <a
          href={midiUrl}
          download="hum2tune_melody.mid"
          className="flex items-center justify-center space-x-2 px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold text-sm transition"
        >
          <Music className="w-4 h-4" />
          <span>Lead Melody (.mid)</span>
        </a>
      </div>
    </div>
  );
}
