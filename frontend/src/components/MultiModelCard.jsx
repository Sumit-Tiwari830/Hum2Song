import React from 'react';
import { Cpu, CheckCircle2, Layers } from 'lucide-react';

export default function MultiModelCard({ modelInfo }) {
  if (!modelInfo || !modelInfo.models_used) return null;

  const agreementPct = Math.round((modelInfo.agreement_score || 0.0) * 100);
  const noteCounts = modelInfo.model_note_counts || {};

  return (
    <div className="glass-card rounded-2xl p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <h3 className="font-bold text-slate-900 dark:text-white flex items-center space-x-2">
          <Layers className="w-5 h-5 text-sky-600 dark:text-cyan-400" />
          <span>Multi-Model Pitch & Neural Ensemble</span>
        </h3>
        <span className="px-3 py-1 text-xs font-bold rounded-full bg-sky-50 text-sky-700 border border-sky-200 dark:bg-cyan-500/15 dark:text-cyan-300 dark:border-cyan-500/30 flex items-center space-x-1.5">
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>
            {modelInfo.mode === 'ensemble'
              ? `${agreementPct}% Cross-Model Consensus`
              : `Single Model: ${modelInfo.mode?.toUpperCase()}`}
          </span>
        </span>
      </div>

      {/* Models Used Badges */}
      <div className="flex flex-wrap gap-2 mb-4">
        {modelInfo.models_used.map((mName, idx) => (
          <div
            key={idx}
            className="px-3 py-1.5 rounded-xl studio-inset text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center space-x-2"
          >
            <Cpu className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>{mName}</span>
          </div>
        ))}
      </div>

      {/* Per-Model Note Counts */}
      {Object.keys(noteCounts).length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {Object.entries(noteCounts).map(([label, count]) => (
            <div
              key={label}
              className={`p-3 rounded-xl border ${
                label === 'Ensemble'
                  ? 'bg-sky-50 border-sky-300 text-sky-900 dark:bg-cyan-500/10 dark:border-cyan-500/30 dark:text-cyan-300'
                  : 'studio-inset text-slate-800 dark:text-slate-300'
              }`}
            >
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">{label} Notes</p>
              <p className="text-base font-extrabold mt-0.5">{count}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
