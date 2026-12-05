import React from 'react';
import { Heart, Activity, Gauge, Music, AudioWaveform } from 'lucide-react';

export default function EmotionCard({ emotionData, keyData }) {
  if (!emotionData || !emotionData.primary_mood) return null;

  // Color mapping based on mood
  const getMoodColor = (mood) => {
    switch (mood) {
      case 'Joyful & Upbeat':
        return 'from-amber-500/20 via-pink-500/10 to-rose-500/20 text-amber-300 border-amber-500/30';
      case 'Chill & Relaxed':
        return 'from-cyan-500/20 via-teal-500/10 to-blue-500/20 text-cyan-300 border-cyan-500/30';
      case 'Intense & Dramatic':
        return 'from-purple-500/20 via-rose-500/10 to-indigo-500/20 text-purple-300 border-purple-500/30';
      default:
        return 'from-indigo-500/20 via-blue-500/10 to-slate-500/20 text-indigo-300 border-indigo-500/30';
    }
  };

  const valencePct = Math.round(((emotionData.valence + 1.0) / 2.0) * 100);
  const arousalPct = Math.round(emotionData.arousal * 100);

  return (
    <div className={`glass-card rounded-2xl p-6 border shadow-xl bg-gradient-to-br ${getMoodColor(emotionData.primary_mood)}`}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-white flex items-center space-x-2">
          <Heart className="w-5 h-5 text-rose-400" />
          <span>Acoustic Emotion & Scale Auto-Tune Analysis</span>
        </h3>
        <span className="px-3 py-1 text-xs font-bold rounded-full bg-slate-900/80 text-rose-300 border border-rose-500/30 flex items-center space-x-1.5">
          <AudioWaveform className="w-3.5 h-3.5 text-rose-400" />
          <span>AI Emotion Extractor</span>
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 mb-4">
        {/* Primary Mood */}
        <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800">
          <p className="text-[11px] font-medium text-slate-400 uppercase tracking-wider mb-1">Detected Mood</p>
          <p className="text-sm font-bold text-rose-400 flex items-center space-x-1.5">
            <span>🎭 {emotionData.primary_mood}</span>
          </p>
        </div>

        {/* Detected Key & Scale Snapping */}
        <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800">
          <p className="text-[11px] font-medium text-slate-400 uppercase tracking-wider mb-1">Scale Auto-Tune</p>
          <p className="text-sm font-bold text-emerald-400 flex items-center space-x-1.5">
            <Music className="w-4 h-4 text-emerald-400" />
            <span>{keyData?.key_name || 'C Major'}</span>
          </p>
        </div>

        {/* Estimated Tempo */}
        <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800">
          <p className="text-[11px] font-medium text-slate-400 uppercase tracking-wider mb-1">Tempo (BPM)</p>
          <p className="text-sm font-bold text-amber-400 flex items-center space-x-1.5">
            <Gauge className="w-4 h-4 text-amber-400" />
            <span>{emotionData.tempo_bpm} BPM ({emotionData.energy_level})</span>
          </p>
        </div>

        {/* Valence / Arousal */}
        <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800">
          <p className="text-[11px] font-medium text-slate-400 uppercase tracking-wider mb-1">Valence / Arousal</p>
          <div className="flex items-center space-x-2 text-xs font-mono font-bold text-cyan-300">
            <Activity className="w-3.5 h-3.5 text-cyan-400" />
            <span>Val: {valencePct}% | Arous: {arousalPct}%</span>
          </div>
        </div>
      </div>

      <p className="text-xs text-slate-300 bg-slate-950/60 p-3 rounded-lg border border-slate-800/60">
        ✨ <span className="font-semibold text-white">Musical Acoustics Analysis:</span> {emotionData.description}
        {keyData && (
          <span className="block mt-1 text-slate-400">
            Auto-Tune engine snapped microtonal pitch variations to the nearest <strong>{keyData.key_name}</strong> diatonic scale degrees (Confidence: {Math.round((keyData.confidence || 0.85) * 100)}%).
          </span>
        )}
      </p>
    </div>
  );
}
