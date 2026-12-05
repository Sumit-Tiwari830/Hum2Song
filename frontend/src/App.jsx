import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@clerk/clerk-react';
import { History, Music } from 'lucide-react';
import Navbar from './components/Navbar';
import AuthPage from './components/AuthPage';
import AdminDashboard from './components/AdminDashboard';
import ReportView from './components/ReportView';
import AudioRecorder from './components/AudioRecorder';
import InstrumentSelector from './components/InstrumentSelector';
import PianoRollVisualizer from './components/PianoRollVisualizer';
import RagHarmonyCard from './components/RagHarmonyCard';
import EmotionCard from './components/EmotionCard';
import MultiModelCard from './components/MultiModelCard';
import StemMixerCard from './components/StemMixerCard';
import AudioOutputCard from './components/AudioOutputCard';

export default function App() {
  const { isLoaded, isSignedIn, getToken } = useAuth();

  // Auth & RBAC State
  const [userProfile, setUserProfile] = useState(null);
  const [authSyncing, setAuthSyncing] = useState(false);
  const [authError, setAuthError] = useState(null);
  const [activeView, setActiveView] = useState('studio');
  const [myHistory, setMyHistory] = useState([]);

  // Studio Input States
  const [audioFile, setAudioFile] = useState(null);
  const [audioUrl, setAudioUrl] = useState(null);

  const [selectedInstrument, setSelectedInstrument] = useState('Grand Piano');
  const [pitchModel, setPitchModel] = useState('ensemble');
  const [chordInstrument, setChordInstrument] = useState('Acoustic Guitar');
  const [drumStyle, setDrumStyle] = useState('Auto (By Mood)');
  const [enableRagBacking, setEnableRagBacking] = useState(true);
  const [addHarmonyLayer, setAddHarmonyLayer] = useState(true);

  const [isLoading, setIsLoading] = useState(false);
  const [isRemixing, setIsRemixing] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const [resultData, setResultData] = useState(null);

  const fetchMyHistory = useCallback(async () => {
    try {
      const token = await getToken();
      if (!token) return;
      const res = await fetch('/api/my/history', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setMyHistory(data.generations || []);
      }
    } catch {
      // Non-blocking history fetch
    }
  }, [getToken]);

  useEffect(() => {
    if (!isLoaded) return;
    if (!isSignedIn) {
      setUserProfile(null);
      setActiveView('studio');
      setResultData(null);
      setMyHistory([]);
      return;
    }

    let cancelled = false;
    const syncProfile = async () => {
      setAuthSyncing(true);
      setAuthError(null);
      try {
        const token = await getToken();
        const resp = await fetch('/api/auth/me', {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await resp.json().catch(() => ({}));
        if (!resp.ok) {
          throw new Error(data.detail || 'Failed to verify user session.');
        }
        if (!cancelled) {
          setUserProfile(data.user);
          fetchMyHistory();
        }
      } catch (err) {
        if (!cancelled) {
          setAuthError(err.message || 'Authentication sync failed.');
        }
      } finally {
        if (!cancelled) setAuthSyncing(false);
      }
    };

    syncProfile();
    return () => {
      cancelled = true;
    };
  }, [isLoaded, isSignedIn, getToken, fetchMyHistory]);

  const handleAudioReady = (file, url) => {
    setAudioFile(file);
    setAudioUrl(url);
    setResultData(null);
    setErrorMsg(null);
  };

  const handleGenerateTune = async () => {
    if (!audioFile) {
      setErrorMsg('Please record or upload a humming audio file first.');
      return;
    }

    setIsLoading(true);
    setErrorMsg(null);

    const formData = new FormData();
    formData.append('file', audioFile);
    formData.append('instrument', selectedInstrument);
    formData.append('chord_instrument', chordInstrument);
    formData.append('drum_style', drumStyle);
    formData.append('pitch_model', pitchModel);
    formData.append('enable_rag_backing', enableRagBacking ? 'true' : 'false');
    formData.append('add_harmony_layer', addHarmonyLayer ? 'true' : 'false');

    try {
      const token = await getToken();
      const response = await fetch('/api/process-humming', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });

      if (!response.ok) {
        let errorDetail = 'Failed to process humming audio.';
        try {
          const errorData = await response.json();
          errorDetail = errorData.detail || errorDetail;
        } catch {
          const rawText = await response.text();
          if (rawText) errorDetail = rawText;
        }
        throw new Error(errorDetail);
      }

      const data = await response.json();
      setResultData(data);
      fetchMyHistory();
    } catch (err) {
      setErrorMsg(err.message || 'Error connecting to backend API.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRemix = async (mixPayload) => {
    if (!resultData?.session_id) return;
    setIsRemixing(true);
    setErrorMsg(null);

    try {
      const token = await getToken();
      const response = await fetch('/api/remix', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          session_id: resultData.session_id,
          ...mixPayload,
        }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.detail || 'Failed to remix stems.');
      }

      const updated = await response.json();
      setResultData((prev) => ({
        ...prev,
        synthesized_audio_url: updated.synthesized_audio_url,
        multitrack_midi_url: updated.multitrack_midi_url,
        stems: updated.stems,
        mix_settings: updated.mix_settings,
      }));
      fetchMyHistory();
    } catch (err) {
      setErrorMsg(err.message || 'Error updating audio mix.');
    } finally {
      setIsRemixing(false);
    }
  };

  if (!isLoaded || (isSignedIn && authSyncing && !userProfile)) {
    return (
      <div className="min-h-screen bg-[#eef2f6] dark:bg-[#0b0e14] bg-studio-ambient text-slate-700 dark:text-slate-300 flex flex-col items-center justify-center space-y-4">
        <div className="w-10 h-10 rounded-full border-2 border-sky-600 dark:border-cyan-400 border-t-transparent animate-spin" />
        <p className="text-xs font-semibold tracking-wide">Loading Hum2Tune Studio...</p>
      </div>
    );
  }

  if (!isSignedIn) {
    return <AuthPage />;
  }

  const isAdmin = userProfile?.role === 'admin' || userProfile?.role === 'master_admin';

  return (
    <div className="min-h-screen bg-[#eef2f6] dark:bg-[#0b0e14] bg-studio-ambient text-slate-900 dark:text-slate-100 flex flex-col transition-colors">
      <Navbar
        userProfile={userProfile}
        activeView={activeView}
        onChangeView={(view) => {
          if (view === 'admin' && !isAdmin) return;
          setActiveView(view);
        }}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {authError && (
          <div className="max-w-3xl mx-auto p-4 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 text-rose-700 dark:text-rose-300 text-sm font-medium">
            ⚠️ {authError}
          </div>
        )}

        {activeView === 'admin' && isAdmin ? (
          <AdminDashboard currentUser={userProfile} />
        ) : activeView === 'report' ? (
          <ReportView activeSessionId={resultData?.session_id} recentHistory={myHistory} />
        ) : (
          <>
            {/* Hero Header */}
            <div className="text-center max-w-3xl mx-auto space-y-2">
              <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                Multi-Model Humming to{' '}
                <span className="text-sky-600 dark:text-cyan-400">
                  Mixed Multi-Track Music
                </span>
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Spotify Basic Pitch Neural CNN + pYIN + YIN + CQT Ensemble, Key-Transposed RAG Harmony & Live Stem Mixer
              </p>
            </div>

            {errorMsg && (
              <div className="max-w-3xl mx-auto p-4 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 text-rose-700 dark:text-rose-400 text-sm font-medium flex items-center justify-between">
                <span>⚠️ {errorMsg}</span>
                <button onClick={() => setErrorMsg(null)} className="font-bold cursor-pointer">×</button>
              </div>
            )}

            {/* Core Input & Control Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <AudioRecorder onAudioReady={handleAudioReady} />

              <InstrumentSelector
                selectedInstrument={selectedInstrument}
                onSelectInstrument={setSelectedInstrument}
                pitchModel={pitchModel}
                onSelectPitchModel={setPitchModel}
                chordInstrument={chordInstrument}
                onSelectChordInstrument={setChordInstrument}
                drumStyle={drumStyle}
                onSelectDrumStyle={setDrumStyle}
                enableRagBacking={enableRagBacking}
                onToggleRag={setEnableRagBacking}
                addHarmonyLayer={addHarmonyLayer}
                onToggleHarmonyLayer={setAddHarmonyLayer}
                onGenerate={handleGenerateTune}
                isLoading={isLoading}
                hasAudio={!!audioFile}
              />
            </div>

            {/* Output, Mixing Studio & Visualizers Section */}
            {resultData && (
              <div className="space-y-6 animate-fade-in">
                <AudioOutputCard
                  audioUrl={resultData.synthesized_audio_url}
                  midiUrl={resultData.midi_file_url}
                  multitrackMidiUrl={resultData.multitrack_midi_url}
                  originalAudioUrl={audioUrl}
                  instrument={selectedInstrument}
                  mixSettings={resultData.mix_settings}
                />

                <StemMixerCard
                  mixSettings={resultData.mix_settings}
                  stems={resultData.stems}
                  onRemix={handleRemix}
                  isRemixing={isRemixing}
                />

                <MultiModelCard modelInfo={resultData.pitch_model_info} />

                <EmotionCard emotionData={resultData.emotion} keyData={resultData.key_detected} />

                <RagHarmonyCard ragData={resultData.rag_harmony} />

                <PianoRollVisualizer notes={resultData.notes} />
              </div>
            )}

            {/* Personal Recent Generations History */}
            {myHistory.length > 0 && (
              <div className="glass-panel rounded-2xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center space-x-2">
                    <History className="w-4 h-4 text-sky-600 dark:text-cyan-400" />
                    <span>Your Recent Studio Tracks ({myHistory.length})</span>
                  </h3>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {myHistory.slice(0, 6).map((item) => (
                    <div
                      key={item.session_id}
                      className="p-4 rounded-xl studio-inset space-y-2.5"
                    >
                      <div className="flex items-start space-x-3">
                        <div className="p-2 rounded-lg bg-sky-100 text-sky-600 dark:bg-cyan-500/10 dark:text-cyan-400">
                          <Music className="w-4 h-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {item.instrument} • {item.key_name}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {item.emotion_mood} • {item.drum_style}
                          </p>
                          <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5 font-mono">
                            {item.num_notes} notes • {new Date(item.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      {item.audio_url && (
                        <audio controls src={item.audio_url} className="w-full h-8 rounded-lg" />
                      )}
                      <div className="flex items-center gap-2 pt-0.5">
                        {item.audio_url && (
                          <a
                            href={item.audio_url}
                            download={`tune_${item.session_id}.wav`}
                            className="px-2.5 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 dark:bg-cyan-500/15 dark:hover:bg-cyan-500/25 dark:text-cyan-300 dark:border-cyan-500/30 text-[11px] font-bold"
                          >
                            Download WAV
                          </a>
                        )}
                        {(item.multitrack_midi_url || item.midi_url) && (
                          <a
                            href={item.multitrack_midi_url || item.midi_url}
                            download={`tune_${item.session_id}.mid`}
                            className="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 dark:bg-indigo-500/15 dark:hover:bg-indigo-500/25 dark:text-indigo-300 dark:border-indigo-500/30 text-[11px] font-bold"
                          >
                            Download MIDI
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </main>

      <footer className="border-t border-slate-200 dark:border-white/5 bg-white/70 dark:bg-[#0d111a]/80 py-6 text-center text-xs text-slate-500">
        <p>Hum2Tune Studio © 2026 | Spotify Basic Pitch Neural CNN + 4-Model Ensemble, ChromaDB RAG, Studio Stem Mixer & Clerk RBAC</p>
      </footer>
    </div>
  );
}
