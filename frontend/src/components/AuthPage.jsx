import React, { useState } from 'react';
import { SignIn, SignUp } from '@clerk/clerk-react';
import { AudioWaveform, Cpu, Database, Sliders, ShieldCheck, Lock } from 'lucide-react';
import BrandLogo from './BrandLogo';

const clerkAppearance = {
  variables: {
    colorPrimary: '#06b6d4',
    colorBackground: '#0d1321',
    colorText: '#f8fafc',
    colorTextSecondary: '#94a3b8',
    colorInputBackground: '#060911',
    colorInputText: '#f8fafc',
    borderRadius: '0.85rem',
  },
  elements: {
    card: 'bg-[#0d1321]/95 border border-white/10 shadow-2xl backdrop-blur-xl',
    headerTitle: 'text-white font-bold',
    headerSubtitle: 'text-slate-400',
    socialButtonsBlockButton: 'bg-slate-900 border border-slate-700 text-white hover:bg-slate-800',
    formFieldInput: 'bg-[#060911] border border-slate-700 text-white',
    formButtonPrimary: 'bg-gradient-to-r from-cyan-500 to-emerald-500 text-slate-950 font-bold hover:opacity-95',
    footerActionLink: 'text-cyan-400 hover:text-cyan-300',
    dividerLine: 'bg-slate-800',
    dividerText: 'text-slate-500',
  },
};

export default function AuthPage() {
  const [authMode, setAuthMode] = useState('signin');

  return (
    <div className="min-h-screen bg-[#060911] bg-studio-ambient text-slate-100 flex flex-col justify-between">
      {/* Top Minimal Brand Strip */}
      <header className="border-b border-white/10 bg-slate-950/70 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <BrandLogo size={38} subtitle="AI Humming-to-Music Workstation" />
          <div className="hidden sm:flex items-center space-x-2 px-3 py-1.5 rounded-full bg-slate-900/90 border border-white/10 text-xs font-semibold text-slate-300">
            <Lock className="w-3.5 h-3.5 text-emerald-400" />
            <span>Secured by Clerk & MongoDB RBAC</span>
          </div>
        </div>
      </header>

      {/* Main Split Showcase & Auth Card */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        
        {/* Left: Product Value Proposition */}
        <div className="lg:col-span-7 space-y-7">
          <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-cyan-500/10 border border-cyan-500/25 text-cyan-300 text-xs font-bold tracking-wide">
            <AudioWaveform className="w-4 h-4" />
            <span>MULTI-MODEL AUDIO STUDIO v2.1</span>
          </div>

          <div className="space-y-4">
            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-white leading-[1.12]">
              Turn Raw Humming Into{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-emerald-400 to-amber-300">
                Mixed Multi-Track Music
              </span>
            </h1>
            <p className="text-base text-slate-400 max-w-2xl leading-relaxed">
              Hum a melody into your microphone and let our self-hosted multi-model AI pipeline extract notes,
              auto-tune to key, classify emotional tone, retrieve RAG chord harmonies, and mix full multi-track stems.
            </p>
          </div>

          {/* Feature Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="glass-panel rounded-2xl p-4 border border-white/10">
              <div className="flex items-center space-x-2.5 mb-1.5">
                <div className="p-2 rounded-lg bg-cyan-500/15 text-cyan-400">
                  <Cpu className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-white">3-Model Pitch Ensemble</h3>
              </div>
              <p className="text-xs text-slate-400">
                Combines pYIN, YIN, and CQT Spectral Tracking with Krumhansl-Kessler key snapping.
              </p>
            </div>

            <div className="glass-panel rounded-2xl p-4 border border-white/10">
              <div className="flex items-center space-x-2.5 mb-1.5">
                <div className="p-2 rounded-lg bg-indigo-500/15 text-indigo-400">
                  <Database className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-white">Key-Transposed RAG Chords</h3>
              </div>
              <p className="text-xs text-slate-400">
                ChromaDB vector retrieval transposed into your exact scale with broken-chord arpeggios.
              </p>
            </div>

            <div className="glass-panel rounded-2xl p-4 border border-white/10">
              <div className="flex items-center space-x-2.5 mb-1.5">
                <div className="p-2 rounded-lg bg-emerald-500/15 text-emerald-400">
                  <Sliders className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-white">Live Stem Mixing Console</h3>
              </div>
              <p className="text-xs text-slate-400">
                Adjust Lead, Chords, Bass, Drums & Original Voice levels with studio stereo reverb.
              </p>
            </div>

            <div className="glass-panel rounded-2xl p-4 border border-white/10">
              <div className="flex items-center space-x-2.5 mb-1.5">
                <div className="p-2 rounded-lg bg-amber-500/15 text-amber-400">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-white">Role-Based Studio Access</h3>
              </div>
              <p className="text-xs text-slate-400">
                Creator workspace for users plus full audit logs and role management for Admins.
              </p>
            </div>
          </div>

          {/* Studio Equalizer Visual Bar */}
          <div className="p-4 rounded-2xl bg-slate-950/80 border border-white/10 flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-xs font-semibold text-slate-300">
                Self-Hosted Audio Engine Ready — Sign in to enter the Studio
              </span>
            </div>
            <div className="flex items-end space-x-1 h-7">
              <div className="w-1.5 bg-cyan-400 rounded-full animate-eq-1" />
              <div className="w-1.5 bg-emerald-400 rounded-full animate-eq-2" />
              <div className="w-1.5 bg-amber-400 rounded-full animate-eq-3" />
              <div className="w-1.5 bg-cyan-400 rounded-full animate-eq-4" />
              <div className="w-1.5 bg-emerald-400 rounded-full animate-eq-5" />
            </div>
          </div>
        </div>

        {/* Right: Clerk Sign In / Sign Up Panel */}
        <div className="lg:col-span-5 flex flex-col items-center">
          <div className="w-full max-w-md space-y-4">
            <div className="flex p-1 rounded-xl bg-slate-900/90 border border-white/10">
              <button
                onClick={() => setAuthMode('signin')}
                className={`flex-1 py-2 text-xs font-bold rounded-lg transition cursor-pointer ${
                  authMode === 'signin'
                    ? 'bg-gradient-to-r from-cyan-500 to-emerald-500 text-slate-950 shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Sign In
              </button>
              <button
                onClick={() => setAuthMode('signup')}
                className={`flex-1 py-2 text-xs font-bold rounded-lg transition cursor-pointer ${
                  authMode === 'signup'
                    ? 'bg-gradient-to-r from-cyan-500 to-emerald-500 text-slate-950 shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Create Account
              </button>
            </div>

            <div className="flex justify-center">
              {authMode === 'signin' ? (
                <SignIn routing="hash" appearance={clerkAppearance} />
              ) : (
                <SignUp routing="hash" appearance={clerkAppearance} />
              )}
            </div>
          </div>
        </div>
      </main>

      <footer className="border-t border-white/5 bg-slate-950/80 py-4 text-center text-xs text-slate-500">
        Hum2Tune Studio © 2026 | Self-Hosted Multi-Model Music Workstation
      </footer>
    </div>
  );
}
