import React from 'react';
import { UserButton } from '@clerk/clerk-react';
import { Layers, ShieldAlert, Crown, ShieldCheck, Music2 } from 'lucide-react';
import BrandLogo from './BrandLogo';

export default function Navbar({ userProfile, activeView, onChangeView }) {
  const role = userProfile?.role || 'user';
  const isAdmin = role === 'admin' || role === 'master_admin';

  return (
    <header className="border-b border-white/10 bg-slate-950/85 backdrop-blur-2xl sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 py-3 flex flex-wrap items-center justify-between gap-3">
        
        {/* Custom Hum2Tune Studio Brand Logo */}
        <BrandLogo size={42} subtitle="Multi-Model Ensemble & Mixing Workstation" />

        {/* Navigation Switcher + Role Badge + Clerk UserButton */}
        <div className="flex items-center space-x-3">
          {userProfile && (
            <div className="flex items-center bg-slate-900/90 p-1 rounded-xl border border-white/10">
              <button
                onClick={() => onChangeView('studio')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center space-x-1.5 transition cursor-pointer ${
                  activeView === 'studio'
                    ? 'bg-gradient-to-r from-cyan-500 to-emerald-500 text-slate-950 shadow'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Music Studio</span>
              </button>

              {isAdmin && (
                <button
                  onClick={() => onChangeView('admin')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center space-x-1.5 transition cursor-pointer ${
                    activeView === 'admin'
                      ? 'bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 shadow'
                      : 'text-amber-300 hover:text-amber-200'
                  }`}
                >
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>Admin Console</span>
                </button>
              )}
            </div>
          )}

          {/* Role Indicator Pill */}
          {role === 'master_admin' && (
            <span className="hidden md:inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-amber-500/15 text-amber-300 border border-amber-500/35 text-xs font-extrabold">
              <Crown className="w-3.5 h-3.5" />
              <span>MASTER ADMIN</span>
            </span>
          )}
          {role === 'admin' && (
            <span className="hidden md:inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-cyan-500/15 text-cyan-300 border border-cyan-500/35 text-xs font-bold">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>ADMIN</span>
            </span>
          )}
          {role === 'user' && (
            <span className="hidden md:inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/10 text-emerald-300 border border-emerald-500/25 text-xs font-semibold">
              <Music2 className="w-3.5 h-3.5" />
              <span>CREATOR</span>
            </span>
          )}

          {/* Clerk Account Avatar & Sign Out */}
          <div className="pl-1 flex items-center">
            <UserButton
              afterSignOutUrl="/"
              appearance={{
                elements: {
                  avatarBox: 'w-9 h-9 ring-2 ring-cyan-500/40',
                },
              }}
            />
          </div>
        </div>

      </div>
    </header>
  );
}
