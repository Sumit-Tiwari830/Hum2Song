import React, { useState } from 'react';
import { SignIn, SignUp } from '@clerk/clerk-react';
import { AudioWaveform, Cpu, Database, Sliders, ShieldCheck, Lock, Sun, Moon } from 'lucide-react';
import BrandLogo from './BrandLogo';
import { useTheme } from '../context/ThemeContext';

export default function AuthPage() {
  const [authMode, setAuthMode] = useState('signin');
  const { isDark, toggleTheme } = useTheme();

  const clerkAppearance = {
    variables: isDark
      ? {
          colorPrimary: '#06b6d4',
          colorBackground: '#121722',
          colorText: '#f8fafc',
          colorTextSecondary: '#94a3b8',
          colorInputBackground: '#0b0e14',
          colorInputText: '#f8fafc',
          borderRadius: '0.75rem',
        }
      : {
          colorPrimary: '#0284c7',
          colorBackground: '#ffffff',
          colorText: '#0f172a',
          colorTextSecondary: '#475569',
          colorInputBackground: '#f8fafc',
          colorInputText: '#0f172a',
          borderRadius: '0.75rem',
        },
    elements: isDark
      ? {
          card: 'bg-[#121722] border border-white/10 shadow-xl',
          headerTitle: 'text-white font-bold',
          headerSubtitle: 'text-slate-400',
          socialButtonsBlockButton: 'bg-slate-900 border border-slate-700 text-white hover:bg-slate-800',
          formFieldInput: 'bg-[#0b0e14] border border-slate-700 text-white',
          formButtonPrimary: 'bg-cyan-500 text-slate-950 font-bold hover:bg-cyan-400',
          footerActionLink: 'text-cyan-400 hover:text-cyan-300',
        }
      : {
          card: 'bg-white border border-slate-200 shadow-lg',
          headerTitle: 'text-slate-900 font-bold',
          headerSubtitle: 'text-slate-500',
          socialButtonsBlockButton: 'bg-slate-50 border border-slate-200 text-slate-800 hover:bg-slate-100',
          formFieldInput: 'bg-slate-50 border border-slate-300 text-slate-900',
          formButtonPrimary: 'bg-slate-900 text-white font-bold hover:bg-slate-800',
          footerActionLink: 'text-sky-600 hover:text-sky-700',
        },
  };

  return (
    <div className="min-h-screen bg-[#eef2f6] dark:bg-[#0b0e14] bg-studio-ambient text-slate-900 dark:text-slate-100 flex flex-col justify-between transition-colors">
      {/* Top Bar */}
      <header className="border-b border-slate-200 dark:border-white/10 bg-white dark:bg-[#0d111a] shadow-sm dark:shadow-none">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <BrandLogo size={38} subtitle="Humming-to-Music Workstation" />
          <div className="flex items-center space-x-3">
            <div className="hidden sm:flex items-center space-x-2 px-3 py-1.5 rounded-full bg-slate-100 dark:bg-slate-900/90 border border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-700 dark:text-slate-300">
              <Lock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Clerk Auth & MongoDB RBAC</span>
            </div>
            <button
              onClick={toggleTheme}
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-amber-300 border border-slate-200 dark:border-white/10 transition cursor-pointer"
              title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Split Showcase & Auth Card */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        
        {/* Left: Product Value Proposition */}
        <div className="lg:col-span-7 space-y-7">
          <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-sky-50 dark:bg-cyan-500/10 border border-sky-200 dark:border-cyan-500/25 text-sky-700 dark:text-cyan-300 text-xs font-bold tracking-wide">
            <AudioWaveform className="w-4 h-4" />
            <span>4-MODEL NEURAL & DSP STUDIO v2.2</span>
          </div>

          <div className="space-y-4">
            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.12]">
              Turn Raw Humming Into{' '}
              <span className="text-sky-600 dark:text-cyan-400">
                Mixed Multi-Track Music
              </span>
            </h1>
            <p className="text-base text-slate-600 dark:text-slate-400 max-w-2xl leading-relaxed">
              Record or upload a vocal melody and let our self-hosted pipeline extract notes with Spotify Basic Pitch
              and multi-model consensus, auto-tune to key, retrieve RAG chord progressions, and mix studio stems.
            </p>
          </div>

          {/* Feature Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="glass-panel rounded-2xl p-4">
              <div className="flex items-center space-x-2.5 mb-1.5">
                <div className="p-2 rounded-lg bg-sky-50 dark:bg-cyan-500/15 text-sky-600 dark:text-cyan-400">
                  <Cpu className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">4-Model Pitch Ensemble</h3>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Fuses Spotify Basic Pitch Neural CNN with pYIN, YIN, CQT, and Key Scale Snapping.
              </p>
            </div>

            <div className="glass-panel rounded-2xl p-4">
              <div className="flex items-center space-x-2.5 mb-1.5">
                <div className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400">
                  <Database className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Key-Transposed RAG Chords</h3>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                ChromaDB vector retrieval transposed into your exact scale with broken-chord arpeggios.
              </p>
            </div>

            <div className="glass-panel rounded-2xl p-4">
              <div className="flex items-center space-x-2.5 mb-1.5">
                <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                  <Sliders className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Live Stem Mixing Console</h3>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Balance Lead, Chords, Bass, Drums & Original Voice levels with studio stereo reverb.
              </p>
            </div>

            <div className="glass-panel rounded-2xl p-4">
              <div className="flex items-center space-x-2.5 mb-1.5">
                <div className="p-2 rounded-lg bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Role-Based Studio Access</h3>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Personal studio history for creators plus full audit logs & role control for Admins.
              </p>
            </div>
          </div>

          {/* Studio Status Strip */}
          <div className="p-4 rounded-2xl studio-inset flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Self-Hosted Audio Engine Ready — Sign in to open your Workstation
              </span>
            </div>
            <div className="flex items-end space-x-1 h-7">
              <div className="w-1.5 bg-sky-500 dark:bg-cyan-400 rounded-full animate-eq-1" />
              <div className="w-1.5 bg-emerald-500 dark:bg-emerald-400 rounded-full animate-eq-2" />
              <div className="w-1.5 bg-amber-500 dark:bg-amber-400 rounded-full animate-eq-3" />
              <div className="w-1.5 bg-sky-500 dark:bg-cyan-400 rounded-full animate-eq-4" />
              <div className="w-1.5 bg-emerald-500 dark:bg-emerald-400 rounded-full animate-eq-5" />
            </div>
          </div>
        </div>

        {/* Right: Clerk Sign In / Sign Up Panel */}
        <div className="lg:col-span-5 flex flex-col items-center">
          <div className="w-full max-w-md space-y-4">
            <div className="flex p-1 rounded-xl bg-slate-200/80 dark:bg-slate-900/90 border border-slate-300/70 dark:border-white/10">
              <button
                onClick={() => setAuthMode('signin')}
                className={`flex-1 py-2 text-xs font-bold rounded-lg transition cursor-pointer ${
                  authMode === 'signin'
                    ? 'bg-white text-slate-900 dark:bg-cyan-500 dark:text-slate-950 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                Sign In
              </button>
              <button
                onClick={() => setAuthMode('signup')}
                className={`flex-1 py-2 text-xs font-bold rounded-lg transition cursor-pointer ${
                  authMode === 'signup'
                    ? 'bg-white text-slate-900 dark:bg-cyan-500 dark:text-slate-950 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                Create Account
              </button>
            </div>

            <div className="flex justify-center">
              {authMode === 'signin' ? (
                <SignIn key={`in-${isDark}`} routing="hash" appearance={clerkAppearance} />
              ) : (
                <SignUp key={`up-${isDark}`} routing="hash" appearance={clerkAppearance} />
              )}
            </div>
          </div>
        </div>
      </main>

      <footer className="border-t border-slate-200 dark:border-white/5 bg-white/70 dark:bg-[#0d111a]/80 py-4 text-center text-xs text-slate-500">
        Hum2Tune Studio © 2026 | Self-Hosted Multi-Model Music Workstation
      </footer>
    </div>
  );
}
