import React from 'react';
import { Disc3, Database, Music2, ShieldCheck } from 'lucide-react';

export default function RagHarmonyCard({ ragData }) {
  if (!ragData || !ragData.genre || ragData.genre === 'N/A') return null;

  const matchPct = Math.round((ragData.similarity_score || 0.85) * 100);

  return (
    <div className="glass-card rounded-2xl p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <h3 className="font-bold text-slate-900 dark:text-white flex items-center space-x-2">
          <Database className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
          <span>Vector RAG Harmony Recommendation</span>
        </h3>
        <span className="px-3 py-1 text-xs font-bold rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 dark:bg-indigo-500/20 dark:text-indigo-300 dark:border-indigo-500/30 flex items-center space-x-1.5">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>{matchPct}% Vector Match</span>
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
        <div className="p-3.5 rounded-xl studio-inset">
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Genre Style</p>
          <p className="text-sm font-bold text-sky-700 dark:text-cyan-400 flex items-center space-x-1.5">
            <Disc3 className="w-4 h-4" />
            <span>{ragData.genre}</span>
          </p>
        </div>

        <div className="p-3.5 rounded-xl studio-inset">
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Key Signature</p>
          <p className="text-sm font-bold text-emerald-700 dark:text-emerald-400 flex items-center space-x-1.5">
            <Music2 className="w-4 h-4" />
            <span>{ragData.key_name}</span>
          </p>
        </div>

        <div className="p-3.5 rounded-xl studio-inset">
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Backing Chords</p>
          <div className="flex flex-wrap items-center gap-1.5 font-mono text-xs font-bold text-amber-700 dark:text-amber-400">
            {ragData.chord_names?.map((chord, idx) => (
              <React.Fragment key={idx}>
                <span className="px-2 py-0.5 rounded bg-amber-50 border border-amber-200 dark:bg-amber-500/10 dark:border-amber-500/20">{chord}</span>
                {idx < ragData.chord_names.length - 1 && <span className="text-slate-400 dark:text-slate-600">→</span>}
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>

      <p className="text-xs text-slate-600 dark:text-slate-400 italic studio-inset p-3 rounded-lg">
        <span className="font-semibold text-slate-900 dark:text-slate-300">RAG Musicology Insight:</span> {ragData.description}
      </p>
    </div>
  );
}
