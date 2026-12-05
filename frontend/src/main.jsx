import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ClerkProvider } from '@clerk/clerk-react';
import './index.css';
import App from './App.jsx';

function RootApp() {
  const envKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY || '';
  const [publishableKey, setPublishableKey] = useState(envKey);
  const [configError, setConfigError] = useState(null);

  useEffect(() => {
    if (publishableKey) return;
    fetch('/api/auth/config')
      .then((res) => res.json())
      .then((data) => {
        if (data.clerk_publishable_key) {
          setPublishableKey(data.clerk_publishable_key);
        } else {
          setConfigError('Missing Clerk Publishable Key in backend configuration.');
        }
      })
      .catch(() => setConfigError('Unable to reach backend authentication configuration.'));
  }, [publishableKey]);

  if (configError) {
    return (
      <div className="min-h-screen bg-[#060911] text-slate-200 flex items-center justify-center p-6">
        <div className="max-w-md w-full p-6 rounded-2xl bg-slate-900 border border-rose-500/30 text-center space-y-2">
          <p className="text-rose-400 font-bold">Authentication Configuration Error</p>
          <p className="text-xs text-slate-400">{configError}</p>
        </div>
      </div>
    );
  }

  if (!publishableKey) {
    return (
      <div className="min-h-screen bg-[#060911] text-slate-300 flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-cyan-400 border-t-transparent animate-spin" />
      </div>
    );
  }

  return (
    <ClerkProvider publishableKey={publishableKey} afterSignOutUrl="/">
      <App />
    </ClerkProvider>
  );
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <RootApp />
  </StrictMode>
);
