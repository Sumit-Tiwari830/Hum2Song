import React from 'react';
import { Heart, Activity, Gauge, Music, AudioWaveform } from 'lucide-react';

export default function EmotionCard({ emotionData, keyData }) {
  if (!emotionData || !emotionData.primary_mood) return null;

  const valencePct = Math.round(((emotionData.valence + 1.0) / 2.0) * 100);
  const arousalPct = Math.round(emotionData.arousal * 100);

  return (
    <div className="glass-card rounded-2xl p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <h3 className="font-bold text-slate-900 dark:text-white flex items-center space-x-2">
          <Heart className="w-5 h-5 text-rose-500 dark:text-rose-400" />
          <span>Acoustic Emotion & Scale Auto-Tune Analysis</span>
        </h3>
        <span className="px-3 py-1 text-xs font-bold rounded-full bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30 flex items-center space-x-1.5">
          <AudioWaveform className="w-3.5 h-3.5" />
          <span>AI Emotion Extractor</span>
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 mb-4">
        <div className="p-3.5 rounded-xl studio-inset">
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Detected Mood</p>
          <p className="text-sm font-bold text-rose-600 dark:text-rose-400">🎭 {emotionData.primary_mood}</p>
        </div>

        <div className="p-3.5 rounded-xl studio-inset">
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Scale Auto-Tune</p>
          <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400 flex items-center space-x-1.5">
            <Music className="w-4 h-4" />
            <span>{keyData?.key_name || 'C Major'}</span>
          </p>
        </div>

        <div className="p-3.5 rounded-xl studio-inset">
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Tempo (BPM)</p>
          <p className="text-sm font-bold text-amber-600 dark:text-amber-400 flex items-center space-x-1.5">
            <Gauge className="w-4 h-4" />
            <span>{emotionData.tempo_bpm} BPM ({emotionData.energy_level})</span>
          </p>
        </div>

        <div className="p-3.5 rounded-xl studio-inset">
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Valence / Arousal</p>
          <div className="flex items-center space-x-2 text-xs font-mono font-bold text-sky-700 dark:text-cyan-300">
            <Activity className="w-3.5 h-3.5" />
            <span>Val: {valencePct}% | Arous: {arousalPct}%</span>
          </div>
        </div>
      </div>

      <p className="text-xs text-slate-600 dark:text-slate-300 studio-inset p-3 rounded-lg">
        <span className="font-semibold text-slate-900 dark:text-white">Musical Acoustics Analysis:</span> {emotionData.description}
        {keyData && (
          <span className="block mt-1 text-slate-500 dark:text-slate-400">
            Auto-Tune engine snapped microtonal pitch variations to the nearest <strong>{keyData.key_name}</strong> diatonic scale degrees (Confidence: {Math.round((keyData.confidence || 0.85) * 100)}%).
          </span>
        )}
      </p>
    </div>
  );
}
