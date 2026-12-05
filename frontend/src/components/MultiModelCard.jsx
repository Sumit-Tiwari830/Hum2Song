import React from 'react';
import { Cpu, CheckCircle2, Layers } from 'lucide-react';

export default function MultiModelCard({ modelInfo }) {
  if (!modelInfo || !modelInfo.models_used) return null;

  const agreementPct = Math.round((modelInfo.agreement_score || 0.0) * 100);
  const noteCounts = modelInfo.model_note_counts || {};

  return (
    <div className="glass-card rounded-2xl p-6 border border-slate-800 shadow-xl bg-gradient-to-br from-slate-900/95 via-cyan-950/20 to-slate-900/95">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <h3 className="font-semibold text-white flex items-center space-x-2">
          <Layers className="w-5 h-5 text-cyan-400" />
          <span>Multi-Model Pitch & Arrangement Ensemble</span>
        </h3>
        <span className="px-3 py-1 text-xs font-bold rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 flex items-center space-x-1.5">
          <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400" />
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
            className="px-3 py-1.5 rounded-xl bg-slate-950/80 border border-slate-800 text-xs font-semibold text-slate-200 flex items-center space-x-2"
          >
            <Cpu className="w-3.5 h-3.5 text-emerald-400" />
            <span>{mName}</span>
          </div>
        ))}
      </div>

      {/* Per-Model Note Counts */}
      {Object.keys(noteCounts).length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {Object.entries(noteCounts).map(([label, count]) => (
            <div
              key={label}
              className={`p-3 rounded-xl border ${
                label === 'Ensemble'
                  ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-300'
                  : 'bg-slate-950/70 border-slate-800 text-slate-300'
              }`}
            >
              <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">{label} Notes</p>
              <p className="text-base font-extrabold mt-0.5">{count}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
