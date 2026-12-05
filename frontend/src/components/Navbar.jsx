import React from 'react';
import { UserButton } from '@clerk/clerk-react';
import { Layers, ShieldAlert, Crown, ShieldCheck, Music2, Sun, Moon, BarChart3 } from 'lucide-react';
import BrandLogo from './BrandLogo';
import { useTheme } from '../context/ThemeContext';

export default function Navbar({ userProfile, activeView, onChangeView }) {
  const { isDark, toggleTheme } = useTheme();
  const role = userProfile?.role || 'user';
  const isAdmin = role === 'admin' || role === 'master_admin';

  return (
    <header className="border-b border-slate-200 dark:border-white/10 bg-white dark:bg-[#0d111a] sticky top-0 z-50 shadow-sm dark:shadow-none transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
        
        <BrandLogo size={40} subtitle="Neural Pitch & Multi-Track Mixing Studio" />

        <div className="flex items-center space-x-2.5 sm:space-x-3">
          {/* Light / Dark Theme Toggle */}
          <button
            onClick={toggleTheme}
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800/90 dark:hover:bg-slate-700 text-slate-700 dark:text-amber-300 border border-slate-200 dark:border-white/10 transition cursor-pointer"
            title={isDark ? 'Switch to Daylight Studio (Light)' : 'Switch to Midnight Studio (Dark)'}
            aria-label="Toggle color theme"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4 text-slate-700" />}
          </button>

          {/* Studio vs Admin Console Switcher */}
          {userProfile && (
            <div className="flex items-center bg-slate-100 dark:bg-slate-900/90 p-1 rounded-xl border border-slate-200 dark:border-white/10">
              <button
                onClick={() => onChangeView('studio')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center space-x-1.5 transition cursor-pointer ${
                  activeView === 'studio'
                    ? 'bg-slate-900 text-white dark:bg-cyan-500 dark:text-slate-950 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Music Studio</span>
              </button>

              <button
                onClick={() => onChangeView('report')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center space-x-1.5 transition cursor-pointer ${
                  activeView === 'report'
                    ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5" />
                <span>Model Report</span>
              </button>

              {isAdmin && (
                <button
                  onClick={() => onChangeView('admin')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center space-x-1.5 transition cursor-pointer ${
                    activeView === 'admin'
                      ? 'bg-amber-500 text-slate-950 shadow-sm'
                      : 'text-amber-700 hover:text-amber-900 dark:text-amber-300 dark:hover:text-amber-200'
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
            <span className="hidden md:inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-amber-50 text-amber-800 border border-amber-300 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/35 text-xs font-extrabold">
              <Crown className="w-3.5 h-3.5" />
              <span>MASTER ADMIN</span>
            </span>
          )}
          {role === 'admin' && (
            <span className="hidden md:inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-sky-50 text-sky-800 border border-sky-200 dark:bg-cyan-500/15 dark:text-cyan-300 dark:border-cyan-500/35 text-xs font-bold">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>ADMIN</span>
            </span>
          )}
          {role === 'user' && (
            <span className="hidden md:inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/25 text-xs font-semibold">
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
                  avatarBox: 'w-9 h-9 ring-2 ring-sky-500/30 dark:ring-cyan-500/40',
                },
              }}
            />
          </div>
        </div>

      </div>
    </header>
  );
}
