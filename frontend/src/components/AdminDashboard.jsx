import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@clerk/clerk-react';
import {
  ShieldAlert,
  Crown,
  ShieldCheck,
  Users,
  Activity,
  Music,
  RefreshCw,
  Trash2,
  UserCheck,
  UserMinus,
  Search,
  Lock,
} from 'lucide-react';

export default function AdminDashboard({ currentUser }) {
  const { getToken } = useAuth();
  const [activeTab, setActiveTab] = useState('logs');
  const [overview, setOverview] = useState(null);
  const [users, setUsers] = useState([]);
  const [logs, setLogs] = useState([]);
  const [generations, setGenerations] = useState([]);

  const [actionFilter, setActionFilter] = useState('ALL');
  const [emailSearch, setEmailSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [banner, setBanner] = useState(null);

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

  const loadDashboardData = useCallback(async () => {
    setLoading(true);
    try {
      const [ov, usr, lg, gen] = await Promise.all([
        authFetch('/api/admin/overview'),
        authFetch('/api/admin/users'),
        authFetch(`/api/admin/logs?limit=150&action=${encodeURIComponent(actionFilter)}&email=${encodeURIComponent(emailSearch)}`),
        authFetch('/api/admin/generations?limit=80'),
      ]);
      setOverview(ov);
      setUsers(usr.users || []);
      setLogs(lg.logs || []);
      setGenerations(gen.generations || []);
    } catch (err) {
      setBanner({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  }, [authFetch, actionFilter, emailSearch]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const handleRoleChange = async (email, newRole) => {
    setBanner(null);
    try {
      await authFetch('/api/admin/users/role', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, role: newRole }),
      });
      setBanner({
        type: 'success',
        text: `Updated role for ${email} to ${newRole.toUpperCase()}.`,
      });
      loadDashboardData();
    } catch (err) {
      setBanner({ type: 'error', text: err.message });
    }
  };

  const handleDeleteUser = async (email) => {
    if (!window.confirm(`Delete user '${email}'? This cannot be undone.`)) return;
    setBanner(null);
    try {
      await authFetch(`/api/admin/users/${encodeURIComponent(email)}`, {
        method: 'DELETE',
      });
      setBanner({ type: 'success', text: `Deleted user ${email}.` });
      loadDashboardData();
    } catch (err) {
      setBanner({ type: 'error', text: err.message });
    }
  };

  const renderRoleBadge = (role) => {
    if (role === 'master_admin') {
      return (
        <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-amber-50 text-amber-800 border border-amber-300 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/40">
          <Crown className="w-3 h-3" />
          <span>MASTER ADMIN</span>
        </span>
      );
    }
    if (role === 'admin') {
      return (
        <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-50 text-sky-800 border border-sky-200 dark:bg-cyan-500/15 dark:text-cyan-300 dark:border-cyan-500/35">
          <ShieldCheck className="w-3 h-3" />
          <span>ADMIN</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700">
        <span>USER</span>
      </span>
    );
  };

  const formatTime = (iso) => {
    if (!iso) return '—';
    try {
      return new Date(iso).toLocaleString();
    } catch {
      return iso;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="glass-panel rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2.5">
            <ShieldAlert className="w-6 h-6 text-amber-600 dark:text-amber-400" />
            <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">Admin Command Center & Audit Logs</h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Signed in as <span className="text-slate-900 dark:text-white font-semibold">{currentUser?.email}</span> • Master Admin (
            <span className="text-amber-700 dark:text-amber-300 font-semibold">{overview?.master_admin_email || 'kiransumit2232@gmail.com'}</span>) is permanently protected.
          </p>
        </div>

        <button
          onClick={loadDashboardData}
          disabled={loading}
          className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-bold text-slate-800 dark:text-white border border-slate-200 dark:border-white/10 flex items-center space-x-2 cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Data</span>
        </button>
      </div>

      {banner && (
        <div
          className={`p-3.5 rounded-xl text-xs font-semibold flex items-center justify-between border ${
            banner.type === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-700 dark:bg-rose-500/10 dark:border-rose-500/30 dark:text-rose-300'
              : 'bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-500/10 dark:border-emerald-500/30 dark:text-emerald-300'
          }`}
        >
          <span>{banner.text}</span>
          <button onClick={() => setBanner(null)} className="font-bold cursor-pointer">×</button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-panel rounded-2xl p-5">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-semibold">
            <span>Total Users</span>
            <Users className="w-4 h-4 text-sky-600 dark:text-cyan-400" />
          </div>
          <p className="text-3xl font-extrabold text-slate-900 dark:text-white mt-2">{overview?.total_users ?? '—'}</p>
        </div>

        <div className="glass-panel rounded-2xl p-5">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-semibold">
            <span>Admins (incl. Master)</span>
            <Crown className="w-4 h-4 text-amber-500 dark:text-amber-400" />
          </div>
          <p className="text-3xl font-extrabold text-amber-600 dark:text-amber-300 mt-2">{overview?.total_admins ?? '—'}</p>
        </div>

        <div className="glass-panel rounded-2xl p-5">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-semibold">
            <span>Songs Generated</span>
            <Music className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="text-3xl font-extrabold text-emerald-600 dark:text-emerald-300 mt-2">{overview?.total_generations ?? '—'}</p>
        </div>

        <div className="glass-panel rounded-2xl p-5">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-semibold">
            <span>Audit Log Events</span>
            <Activity className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          </div>
          <p className="text-3xl font-extrabold text-indigo-600 dark:text-indigo-300 mt-2">{overview?.total_logs ?? '—'}</p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'logs', label: `System & Audit Logs (${logs.length})`, icon: Activity },
          { id: 'users', label: `Users & Role Control (${users.length})`, icon: Users },
          { id: 'generations', label: `All Generations (${generations.length})`, icon: Music },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center space-x-2 border transition cursor-pointer ${
                active
                  ? 'bg-slate-900 text-white border-slate-900 dark:bg-cyan-500/20 dark:border-cyan-400/50 dark:text-white'
                  : 'bg-white dark:bg-slate-900/70 border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: AUDIT LOGS */}
      {activeTab === 'logs' && (
        <div className="glass-panel rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {['ALL', 'AUTH', 'GENERATE_TUNE', 'REMIX_STEMS', 'ROLE', 'ERROR'].map((f) => (
                <button
                  key={f}
                  onClick={() => setActionFilter(f)}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer ${
                    actionFilter === f
                      ? 'bg-slate-900 text-white border-slate-900 dark:bg-cyan-500 dark:text-slate-950 dark:border-cyan-400'
                      : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-700 dark:hover:bg-slate-800'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={emailSearch}
                onChange={(e) => setEmailSearch(e.target.value)}
                placeholder="Filter by user email..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-sky-500 dark:focus:border-cyan-400"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 uppercase text-[10px]">
                  <th className="py-3 px-3">Timestamp</th>
                  <th className="py-3 px-3">Action</th>
                  <th className="py-3 px-3">Actor</th>
                  <th className="py-3 px-3">Role</th>
                  <th className="py-3 px-3">Target & Details</th>
                  <th className="py-3 px-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800/70">
                {logs.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="py-8 text-center text-slate-500">
                      No logs match the selected filter.
                    </td>
                  </tr>
                ) : (
                  logs.map((log) => (
                    <tr key={log.log_id} className="hover:bg-slate-50 dark:hover:bg-slate-900/60">
                      <td className="py-2.5 px-3 font-mono text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {formatTime(log.timestamp)}
                      </td>
                      <td className="py-2.5 px-3 font-bold text-sky-700 dark:text-cyan-300 whitespace-nowrap">{log.action}</td>
                      <td className="py-2.5 px-3 text-slate-800 dark:text-slate-200">{log.actor_email}</td>
                      <td className="py-2.5 px-3">{renderRoleBadge(log.actor_role)}</td>
                      <td className="py-2.5 px-3 text-slate-600 dark:text-slate-400 max-w-md truncate">
                        {log.target && <span className="text-slate-900 dark:text-slate-200 font-semibold mr-2">[{log.target}]</span>}
                        {log.details && Object.keys(log.details).length > 0 ? JSON.stringify(log.details) : '—'}
                      </td>
                      <td className="py-2.5 px-3">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            log.status === 'SUCCESS'
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                              : log.status === 'DENIED'
                              ? 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300'
                              : 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300'
                          }`}
                        >
                          {log.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: USERS & ROLE MANAGEMENT */}
      {activeTab === 'users' && (
        <div className="glass-panel rounded-2xl p-5 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 uppercase text-[10px]">
                <th className="py-3 px-3">User</th>
                <th className="py-3 px-3">Email</th>
                <th className="py-3 px-3">Role</th>
                <th className="py-3 px-3">Songs</th>
                <th className="py-3 px-3">Last Login</th>
                <th className="py-3 px-3 text-right">Admin Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800/70">
              {users.map((u) => {
                const isMaster = u.is_master || u.role === 'master_admin';
                const isSelf = u.email === currentUser?.email;
                return (
                  <tr key={u.email} className={`hover:bg-slate-50 dark:hover:bg-slate-900/60 ${isMaster ? 'bg-amber-50/50 dark:bg-amber-500/5' : ''}`}>
                    <td className="py-3 px-3 font-semibold text-slate-900 dark:text-white">{u.full_name || 'User'}</td>
                    <td className="py-3 px-3 font-mono text-slate-700 dark:text-slate-300">{u.email}</td>
                    <td className="py-3 px-3">{renderRoleBadge(u.role)}</td>
                    <td className="py-3 px-3 font-mono text-emerald-700 dark:text-emerald-300">{u.total_generations ?? 0}</td>
                    <td className="py-3 px-3 text-slate-500 dark:text-slate-400 whitespace-nowrap">{formatTime(u.last_login_at)}</td>
                    <td className="py-3 px-3 text-right">
                      {isMaster ? (
                        <span className="inline-flex items-center space-x-1 text-[11px] font-bold text-amber-800 dark:text-amber-300/90 px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-500/10 border border-amber-300 dark:border-amber-500/25">
                          <Lock className="w-3 h-3" />
                          <span>Permanent & Protected</span>
                        </span>
                      ) : (
                        <div className="inline-flex items-center space-x-2">
                          {u.role === 'user' && (
                            <button
                              onClick={() => handleRoleChange(u.email, 'admin')}
                              className="px-2.5 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 dark:bg-cyan-500/15 dark:hover:bg-cyan-500/25 dark:text-cyan-300 dark:border-cyan-500/30 text-[11px] font-bold inline-flex items-center space-x-1 cursor-pointer"
                            >
                              <UserCheck className="w-3.5 h-3.5" />
                              <span>Make Admin</span>
                            </button>
                          )}
                          {u.role === 'admin' && currentUser?.role === 'master_admin' && (
                            <button
                              onClick={() => handleRoleChange(u.email, 'user')}
                              className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 dark:bg-amber-500/15 dark:hover:bg-amber-500/25 dark:text-amber-300 dark:border-amber-500/30 text-[11px] font-bold inline-flex items-center space-x-1 cursor-pointer"
                            >
                              <UserMinus className="w-3.5 h-3.5" />
                              <span>Revoke Admin</span>
                            </button>
                          )}
                          {!isSelf && (u.role === 'user' || currentUser?.role === 'master_admin') && (
                            <button
                              onClick={() => handleDeleteUser(u.email)}
                              className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 dark:bg-rose-500/15 dark:hover:bg-rose-500/25 dark:text-rose-300 dark:border-rose-500/30 text-[11px] font-bold inline-flex items-center space-x-1 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Delete</span>
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 3: GENERATIONS MONITOR */}
      {activeTab === 'generations' && (
        <div className="glass-panel rounded-2xl p-5 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 uppercase text-[10px]">
                <th className="py-3 px-3">Time</th>
                <th className="py-3 px-3">User Email</th>
                <th className="py-3 px-3">Model</th>
                <th className="py-3 px-3">Lead / Chords / Drums</th>
                <th className="py-3 px-3">Key & Mood</th>
                <th className="py-3 px-3">Notes</th>
                <th className="py-3 px-3">Saved Tune</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800/70">
              {generations.map((g) => (
                <tr key={g.session_id} className="hover:bg-slate-50 dark:hover:bg-slate-900/60">
                  <td className="py-2.5 px-3 font-mono text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">{formatTime(g.created_at)}</td>
                  <td className="py-2.5 px-3 text-slate-800 dark:text-slate-200">{g.user_email}</td>
                  <td className="py-2.5 px-3 font-bold text-sky-700 dark:text-cyan-300 uppercase">{g.pitch_model}</td>
                  <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300">
                    {g.instrument} + {g.chord_instrument} ({g.drum_style})
                  </td>
                  <td className="py-2.5 px-3 text-emerald-700 dark:text-emerald-300">
                    {g.key_name} • {g.emotion_mood}
                  </td>
                  <td className="py-2.5 px-3 font-mono text-slate-900 dark:text-white">{g.num_notes}</td>
                  <td className="py-2.5 px-3">
                    {g.audio_url ? (
                      <audio controls src={g.audio_url} className="h-7 w-44 rounded" />
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
