import React from 'react';
import { Activity, Music } from 'lucide-react';

export default function PianoRollVisualizer({ notes }) {
  if (!notes || notes.length === 0) return null;

  const maxTime = Math.max(...notes.map((n) => n.end_time)) || 4.0;
  const minMidi = Math.min(...notes.map((n) => n.pitch_midi)) - 2;
  const maxMidi = Math.max(...notes.map((n) => n.pitch_midi)) + 2;
  const midiRange = Math.max(1, maxMidi - minMidi);

  return (
    <div className="glass-card rounded-2xl p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-bold text-slate-900 dark:text-white flex items-center space-x-2">
          <Activity className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
          <span>Interactive Piano Roll & Note Transcription</span>
        </h3>
        <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20">
          {notes.length} Notes Detected
        </span>
      </div>

      {/* Piano Roll Grid */}
      <div className="studio-inset rounded-xl p-4 mb-5 relative overflow-hidden">
        <div className="h-44 relative flex flex-col justify-between">
          <div className="absolute inset-0 grid grid-cols-8 divide-x divide-slate-200 dark:divide-slate-800/50 pointer-events-none">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="h-full"></div>
            ))}
          </div>

          {notes.map((note, idx) => {
            const leftPct = (note.start_time / maxTime) * 100;
            const widthPct = Math.max(3, (note.duration / maxTime) * 100);
            const bottomPct = ((note.pitch_midi - minMidi) / midiRange) * 80 + 10;

            return (
              <div
                key={idx}
                style={{
                  left: `${leftPct}%`,
                  width: `${widthPct}%`,
                  bottom: `${bottomPct}%`,
                }}
                className="absolute h-6 rounded-md bg-emerald-600 dark:bg-emerald-500 text-white dark:text-slate-950 font-bold text-[10px] flex items-center justify-center shadow-sm border border-emerald-400/50 transition hover:scale-105"
                title={`${note.pitch_name} (MIDI ${note.pitch_midi}) - ${note.frequency_hz} Hz [${note.start_time}s - ${note.end_time}s]`}
              >
                {note.pitch_name}
              </div>
            );
          })}
        </div>

        <div className="flex justify-between mt-2 pt-2 border-t border-slate-200 dark:border-slate-800 text-[10px] text-slate-500 font-mono">
          <span>0.0s</span>
          <span>{(maxTime * 0.25).toFixed(1)}s</span>
          <span>{(maxTime * 0.5).toFixed(1)}s</span>
          <span>{(maxTime * 0.75).toFixed(1)}s</span>
          <span>{maxTime.toFixed(1)}s</span>
        </div>
      </div>

      {/* Note Badges */}
      <div className="flex flex-wrap gap-2">
        {notes.map((note, i) => (
          <div
            key={i}
            className="px-3 py-1.5 rounded-lg studio-inset text-xs font-mono flex items-center space-x-2"
          >
            <Music className="w-3.5 h-3.5 text-sky-600 dark:text-cyan-400" />
            <span className="font-bold text-slate-900 dark:text-white">{note.pitch_name}</span>
            <span className="text-slate-300 dark:text-slate-600">|</span>
            <span className="text-slate-600 dark:text-slate-400">{note.frequency_hz} Hz</span>
            <span className="text-slate-300 dark:text-slate-600">|</span>
            <span className="text-slate-600 dark:text-slate-400">{note.duration}s</span>
          </div>
        ))}
      </div>
    </div>
  );
}
