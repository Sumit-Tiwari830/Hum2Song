import React from 'react';

export default function BrandLogo({ size = 40, showText = true, subtitle = 'AI Humming-to-Music Workstation' }) {
  return (
    <div className="flex items-center space-x-3 select-none">
      <div
        style={{ width: size, height: size }}
        className="relative flex-shrink-0 rounded-xl shadow-lg shadow-cyan-500/20 overflow-hidden"
      >
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none" className="w-full h-full">
          <defs>
            <linearGradient id="brandBg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#0f172a" />
              <stop offset="100%" stopColor="#020617" />
            </linearGradient>
            <linearGradient id="brandWave" x1="8" y1="32" x2="56" y2="32" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#06b6d4" />
              <stop offset="50%" stopColor="#10b981" />
              <stop offset="100%" stopColor="#f59e0b" />
            </linearGradient>
          </defs>
          <rect width="64" height="64" rx="16" fill="url(#brandBg)" />
          <rect x="1.5" y="1.5" width="61" height="61" rx="14.5" stroke="url(#brandWave)" strokeOpacity="0.5" strokeWidth="2" />
          <rect x="12" y="27" width="4" height="10" rx="2" fill="#06b6d4" />
          <rect x="19" y="20" width="4" height="24" rx="2" fill="#22d3ee" />
          <rect x="26" y="14" width="4" height="36" rx="2" fill="#10b981" />
          <rect x="33" y="22" width="4" height="20" rx="2" fill="#34d399" />
          <path
            d="M41 40V16.5C41 15.6 41.8 14.9 42.7 15.1L52.5 17.5C53.4 17.7 54 18.5 54 19.4V24.5L45 22.3V41.5C45 45.1 41.8 48 38 48C34.7 48 32 45.6 32 42.5C32 39.4 34.7 37 38 37C39.1 37 40.1 37.3 41 37.8V40Z"
            fill="url(#brandWave)"
          />
        </svg>
      </div>

      {showText && (
        <div>
          <div className="flex items-center space-x-2">
            <span className="font-extrabold text-lg sm:text-xl tracking-tight text-white">
              Hum2Tune <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-emerald-400 to-amber-300">Studio</span>
            </span>
          </div>
          {subtitle && (
            <p className="text-[11px] text-slate-400 font-medium tracking-wide">{subtitle}</p>
          )}
        </div>
      )}
    </div>
  );
}
