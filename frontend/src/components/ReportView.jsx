import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@clerk/clerk-react';
import {
  BarChart3,
  Cpu,
  RefreshCw,
  Download,
  Sparkles,
  CheckCircle2,
  Clock,
  Layers,
  Database,
  Sliders,
  AudioWaveform,
} from 'lucide-react';

export default function ReportView({ activeSessionId, recentHistory = [] }) {
  const { getToken } = useAuth();
  const targetSessionId = activeSessionId || recentHistory[0]?.session_id || null;

  const [liveComparison, setLiveComparison] = useState(null);
  const [comparingLive, setComparingLive] = useState(false);

  const [benchmark, setBenchmark] = useState(null);
  const [runningBenchmark, setRunningBenchmark] = useState(false);
  const [chartNonce, setChartNonce] = useState(Date.now());
  const [errorMsg, setErrorMsg] = useState(null);

  const authFetch = useCallback(
    async (url, options = {}) => {
      const token = await getToken();
      const resp = await fetch(url, {
        ...options,
        headers: {
          ...(options.headers || {}),
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        throw new Error(data.detail || `Request failed (${resp.status})`);
      }
      return data;
    },
    [getToken]
  );

  const loadSavedBenchmark = useCallback(async () => {
    try {
      const data = await authFetch('/api/report/benchmark');
      setBenchmark(data);
    } catch (err) {
      setErrorMsg(err.message);
    }
  }, [authFetch]);

  useEffect(() => {
    loadSavedBenchmark();
  }, [loadSavedBenchmark]);

  const handleRunLiveComparison = async () => {
    if (!targetSessionId) return;
    setComparingLive(true);
    setErrorMsg(null);
    try {
      const data = await authFetch(`/api/report/compare-session/${encodeURIComponent(targetSessionId)}`, {
        method: 'POST',
      });
      setLiveComparison(data);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setComparingLive(false);
    }
  };

  const handleRunFullBenchmark = async () => {
    setRunningBenchmark(true);
    setErrorMsg(null);
    try {
      const data = await authFetch('/api/report/benchmark/run', { method: 'POST' });
      setBenchmark(data);
      setChartNonce(Date.now());
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setRunningBenchmark(false);
    }
  };

  const maxLiveLatency = liveComparison?.comparisons
    ? Math.max(...liveComparison.comparisons.map((r) => r.latency_ms), 1)
    : 1;

  return (
    <div className="space-y-7">
      {/* Header */}
      <div className="glass-panel rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2.5">
            <BarChart3 className="w-6 h-6 text-sky-600 dark:text-cyan-400" />
            <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
              Model Comparison & Novelty Report
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Generate on-demand side-by-side comparisons across Spotify Basic Pitch CNN, pYIN, YIN, CQT, and our 4-Model Ensemble.
          </p>
        </div>

        {benchmark?.available && (
          <a
            href="/api/report/download"
            download="Hum2Tune_Evaluation_Report.md"
            className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-cyan-500 dark:hover:bg-cyan-400 text-white dark:text-slate-950 text-xs font-bold flex items-center space-x-2 shadow-sm transition"
          >
            <Download className="w-4 h-4" />
            <span>Download Report (.md)</span>
          </a>
        )}
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center justify-between">
          <span>⚠️ {errorMsg}</span>
          <button onClick={() => setErrorMsg(null)} className="font-bold cursor-pointer">×</button>
        </div>
      )}

      {/* SECTION 1: LIVE RECORDING COMPARISON */}
      <div className="glass-panel rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center space-x-2">
              <AudioWaveform className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              <span>1. Live Comparison on Your Humming Recording</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {targetSessionId
                ? `Ready to benchmark all 6 pipelines on your latest track (Session: ${targetSessionId}).`
                : 'Generate a track in Music Studio first, then click here to compare all models on your own voice.'}
            </p>
          </div>

          <button
            onClick={handleRunLiveComparison}
            disabled={!targetSessionId || comparingLive}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center space-x-2 transition ${
              !targetSessionId
                ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                : comparingLive
                ? 'bg-emerald-600/70 text-white cursor-wait'
                : 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer shadow-sm'
            }`}
          >
            <RefreshCw className={`w-4 h-4 ${comparingLive ? 'animate-spin' : ''}`} />
            <span>{comparingLive ? 'Comparing All Models...' : 'Compare All Models on My Recording'}</span>
          </button>
        </div>

        {liveComparison && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-xl studio-inset">
                <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase">Audio Length</p>
                <p className="text-lg font-extrabold text-slate-900 dark:text-white mt-0.5">
                  {liveComparison.audio_duration_sec}s
                </p>
              </div>
              <div className="p-3.5 rounded-xl studio-inset">
                <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase">Detected Scale Key</p>
                <p className="text-lg font-extrabold text-emerald-600 dark:text-emerald-400 mt-0.5">
                  {liveComparison.detected_key}
                </p>
              </div>
              <div className="p-3.5 rounded-xl studio-inset">
                <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase">Cross-Model Consensus</p>
                <p className="text-lg font-extrabold text-sky-600 dark:text-cyan-400 mt-0.5">
                  {liveComparison.ensemble_agreement_pct}%
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 uppercase text-[10px]">
                    <th className="py-3 px-3">Model / Pipeline</th>
                    <th className="py-3 px-3">Notes</th>
                    <th className="py-3 px-3">Pitch Range</th>
                    <th className="py-3 px-3">Auto-Tune Fixes</th>
                    <th className="py-3 px-3">Latency (ms)</th>
                    <th className="py-3 px-3 w-44">Relative Speed</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800/70">
                  {liveComparison.comparisons.map((row) => {
                    const widthPct = Math.max(6, Math.round((row.latency_ms / maxLiveLatency) * 100));
                    const isEnsemble = row.pipeline.includes('Ensemble');
                    return (
                      <tr
                        key={row.pipeline}
                        className={isEnsemble ? 'bg-sky-50/60 dark:bg-cyan-500/5' : 'hover:bg-slate-50 dark:hover:bg-slate-900/50'}
                      >
                        <td className="py-2.5 px-3 font-bold text-slate-900 dark:text-white">{row.pipeline}</td>
                        <td className="py-2.5 px-3 font-mono font-bold text-sky-700 dark:text-cyan-300">{row.notes_detected}</td>
                        <td className="py-2.5 px-3 font-mono text-slate-700 dark:text-slate-300">{row.pitch_range}</td>
                        <td className="py-2.5 px-3 font-mono text-emerald-700 dark:text-emerald-300">
                          {row.scale_corrections > 0 ? `${row.scale_corrections} notes tuned` : '—'}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-slate-700 dark:text-slate-300">{row.latency_ms} ms</td>
                        <td className="py-2.5 px-3">
                          <div className="w-full h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                            <div
                              style={{ width: `${widthPct}%` }}
                              className={`h-full rounded-full ${
                                isEnsemble ? 'bg-sky-600 dark:bg-cyan-400' : 'bg-indigo-500 dark:bg-indigo-400'
                              }`}
                            />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* SECTION 2: GROUND-TRUTH BENCHMARK REPORT */}
      <div className="glass-panel rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center space-x-2">
              <CheckCircle2 className="w-5 h-5 text-sky-600 dark:text-cyan-400" />
              <span>2. Ground-Truth Accuracy & Latency Benchmark</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {benchmark?.dataset || 'Standard vocal-humming ground-truth benchmark (runs on-demand when clicked).'}
            </p>
          </div>

          <button
            onClick={handleRunFullBenchmark}
            disabled={runningBenchmark}
            className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center space-x-2 cursor-pointer shadow-sm transition"
          >
            <Clock className={`w-4 h-4 ${runningBenchmark ? 'animate-spin' : ''}`} />
            <span>{runningBenchmark ? 'Running Ground-Truth Benchmark...' : 'Re-Run Ground-Truth Benchmark'}</span>
          </button>
        </div>

        {benchmark?.available && benchmark.summary?.length > 0 ? (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 uppercase text-[10px]">
                    <th className="py-3 px-3">Pipeline</th>
                    <th className="py-3 px-3">Exact Pitch Acc</th>
                    <th className="py-3 px-3">Chroma Acc</th>
                    <th className="py-3 px-3">Onset F1</th>
                    <th className="py-3 px-3">Octave Error</th>
                    <th className="py-3 px-3">MAE (Semi)</th>
                    <th className="py-3 px-3">Avg Latency</th>
                    <th className="py-3 px-3">RTF</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800/70">
                  {benchmark.summary.map((row) => {
                    const highlight = row.pipeline.includes('Basic Pitch') || row.pipeline.includes('ScaleSnapper');
                    return (
                      <tr
                        key={row.pipeline}
                        className={highlight ? 'bg-emerald-50/60 dark:bg-emerald-500/5' : 'hover:bg-slate-50 dark:hover:bg-slate-900/50'}
                      >
                        <td className="py-2.5 px-3 font-bold text-slate-900 dark:text-white">{row.pipeline}</td>
                        <td className="py-2.5 px-3 font-mono font-bold text-sky-700 dark:text-cyan-300">{row.pitch_acc_pct}%</td>
                        <td className="py-2.5 px-3 font-mono text-slate-700 dark:text-slate-300">{row.chroma_acc_pct}%</td>
                        <td className="py-2.5 px-3 font-mono font-bold text-emerald-700 dark:text-emerald-300">{row.onset_f1_pct}%</td>
                        <td className="py-2.5 px-3 font-mono text-slate-700 dark:text-slate-300">{row.octave_err_pct}%</td>
                        <td className="py-2.5 px-3 font-mono text-slate-700 dark:text-slate-300">{row.mae_semitones}</td>
                        <td className="py-2.5 px-3 font-mono text-slate-700 dark:text-slate-300">{row.avg_latency_ms} ms</td>
                        <td className="py-2.5 px-3 font-mono text-amber-700 dark:text-amber-300">{row.rtf}x</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Embedded High-Res PNG Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2">
              <div className="p-3 rounded-xl studio-inset">
                <p className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">Accuracy & F1 Comparison Chart</p>
                <img
                  src={`${benchmark.charts.accuracy}?v=${chartNonce}`}
                  alt="Model Accuracy Comparison Chart"
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white"
                />
              </div>
              <div className="p-3 rounded-xl studio-inset">
                <p className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">CPU Inference Latency Chart</p>
                <img
                  src={`${benchmark.charts.latency}?v=${chartNonce}`}
                  alt="Model Latency Comparison Chart"
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white"
                />
              </div>
            </div>
          </>
        ) : (
          <div className="p-6 rounded-xl studio-inset text-center text-xs text-slate-500">
            No benchmark report generated yet. Click <strong>Re-Run Ground-Truth Benchmark</strong> above to generate metrics and charts.
          </div>
        )}
      </div>

      {/* SECTION 3: NOVELTY SUMMARY FOR VIVA / EXAMINERS */}
      <div className="glass-panel rounded-2xl p-6 space-y-4">
        <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center space-x-2">
          <Cpu className="w-5 h-5 text-amber-600 dark:text-amber-400" />
          <span>3. Core Project Novelty Highlights</span>
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl studio-inset space-y-1.5">
            <Cpu className="w-4 h-4 text-sky-600 dark:text-cyan-400" />
            <h4 className="text-xs font-bold text-slate-900 dark:text-white">4-Model Neural+DSP Ensemble</h4>
            <p className="text-[11px] text-slate-600 dark:text-slate-400">
              Combines Spotify Basic Pitch ONNX CNN with pYIN, YIN, and CQT Spectral tracking instead of relying on one noisy estimator.
            </p>
          </div>
          <div className="p-4 rounded-xl studio-inset space-y-1.5">
            <AudioWaveform className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <h4 className="text-xs font-bold text-slate-900 dark:text-white">Diatonic Scale Auto-Tune</h4>
            <p className="text-[11px] text-slate-600 dark:text-slate-400">
              Estimates key signature via Krumhansl-Kessler profiles and snaps off-key vocal drift to valid scale degrees.
            </p>
          </div>
          <div className="p-4 rounded-xl studio-inset space-y-1.5">
            <Database className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <h4 className="text-xs font-bold text-slate-900 dark:text-white">Key-Transposed Vector RAG</h4>
            <p className="text-[11px] text-slate-600 dark:text-slate-400">
              Retrieves matching progressions in ChromaDB using contour embeddings + IJCAI 2023 scale overlap & transposes to key.
            </p>
          </div>
          <div className="p-4 rounded-xl studio-inset space-y-1.5">
            <Sliders className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <h4 className="text-xs font-bold text-slate-900 dark:text-white">5-Stem Interactive Mixer</h4>
            <p className="text-[11px] text-slate-600 dark:text-slate-400">
              Outputs Lead, Arpeggio Chords, Bass, Procedural Drums & Original Voice blend with studio reverb and multi-track MIDI.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
