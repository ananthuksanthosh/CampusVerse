import { useState, useEffect, useCallback } from 'react';
import { Layout, ShieldAlert, Users, Clock, FileText, Users as UsersIcon } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { db } from '@/services/supabaseService';
import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/Button';
import { supabase } from '@/lib/supabase';

export function AdminDashboard() {
  const { identity, isAuthenticated, isLoading } = useAuth();
  const [stats, setStats] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [reports, setReports] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'overview' | 'users' | 'reports' | 'logs'>('overview');

  const loadStats = useCallback(async () => {
    try {
      const s = await db.getAdminStats();
      setStats(s);
    } catch (err) {
      console.error('Failed to load stats:', err);
    }
  }, []);

  const loadUsers = useCallback(async () => {
    try {
      const u = await db.listUsers();
      setUsers(u);
    } catch (err) {
      console.error('Failed to load users:', err);
    }
  }, []);

  const loadReports = useCallback(async () => {
    try {
      const { data } = await supabase
        .from('reports')
        .select('*')
        .order('created_at', { ascending: false });
      setReports(data || []);
    } catch (err) {
      console.error('Failed to load reports:', err);
    }
  }, []);

  const loadLogs = useCallback(async () => {
    try {
      const { data } = await supabase
        .from('moderation_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);
      setLogs(data || []);
    } catch (err) {
      console.error('Failed to load logs:', err);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated && !isLoading) {
      void loadStats();
      void loadUsers();
      void loadReports();
      void loadLogs();
      setLoading(false);
    }
  }, [isAuthenticated, isLoading, loadStats, loadUsers, loadReports, loadLogs]);

  const suspendUser = async (userId: string, reason: string) => {
    try {
      await db.suspendUser(userId, reason);
      void loadUsers();
      void loadStats();
    } catch (err: any) {
      alert(err.message || 'Failed to suspend user');
    }
  };

  const resolveReport = async (id: string, status: string) => {
    try {
      await db.updateReportStatus(id, status);
      void loadReports();
    } catch (err: any) {
      alert(err.message || 'Failed to update report');
    }
  };

  if (isLoading || !identity) return null;

  return (
    <div className="p-6 md:p-8 space-y-6">
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 bg-purple-600/20 rounded-xl flex items-center justify-center text-purple-400">
          <Layout className="w-5 h-5" />
        </div>
        <h1 className="text-2xl font-bold text-white">Admin Dashboard</h1>
      </div>

      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard title="Total Members" value={stats.total_users} icon={<UsersIcon className="w-5 h-5 text-blue-400" />} color="text-blue-400" />
          <StatCard title="Online Now" value={stats.online_users} icon={<Clock className="w-5 h-5 text-green-400" />} color="text-green-400" />
          <StatCard title="Total Reports" value={stats.total_reports} icon={<FileText className="w-5 h-5 text-yellow-400" />} color="text-yellow-400" />
          <StatCard title="Pending Reports" value={stats.pending_reports} icon={<ShieldAlert className="w-5 h-5 text-red-400" />} color="text-red-400" />
        </div>
      )}

      <div className="flex gap-2 mb-2 border-b border-slate-800 pb-2">
        {(['overview', 'users', 'reports', 'logs'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 ${
              tab === t
                ? 'border-purple-500 text-purple-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="glass-card p-6">
          <h2 className="text-sm font-semibold text-slate-300 mb-4 uppercase tracking-wider">Platform Overview</h2>
          <p className="text-sm text-slate-400 mb-4">Monitor campus activity and community health.</p>
        </div>
      )}

      {tab === 'users' && (
        <div className="glass-card overflow-hidden">
          <div className="p-4 border-b border-slate-800">
            <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-wider">Registered Members</h2>
          </div>
          <div className="divide-y divide-slate-800/50">
            {users.length === 0 ? (
              <div className="p-8 text-center text-slate-500">No users found.</div>
            ) : (
              users.map((u) => (
                <div key={u.id} className="p-4 flex items-center justify-between group hover:bg-slate-800/30">
                  <div className="flex items-center gap-3">
                    <Avatar
                      character={u.character || { name: 'User', display_name: 'User', avatar_url: '' }}
                      size="sm"
                    />
                    <div>
                      <div className="text-sm font-medium text-white">{u.character?.name}</div>
                      <div className="text-xs text-slate-500">{u.department} • {u.academic_year}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-xs">
                      {u.is_active ? (
                        <span className="text-green-400">● Online</span>
                      ) : (
                        <span className="text-slate-500">● Offline</span>
                      )}
                    </div>
                    {u.is_active && (
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => suspendUser(u.user_id, 'Administrative action')}
                      >
                        Suspend
                      </Button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'reports' && (
        <div className="glass-card overflow-hidden">
          <div className="p-4 border-b border-slate-800">
            <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-wider">Reports</h2>
          </div>
          <div className="divide-y divide-slate-800/50">
            {reports.length === 0 ? (
              <div className="p-8 text-center text-slate-500">No reports.</div>
            ) : (
              reports.map((r) => (
                <div key={r.id} className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className={`text-[10px] px-2 py-0.5 rounded ${
                        r.status === 'pending'
                          ? 'bg-yellow-500/20 text-yellow-400'
                          : r.status === 'resolved'
                          ? 'bg-green-500/20 text-green-400'
                          : 'bg-slate-500/20 text-slate-400'
                      }`}>{r.status}</span>
                      <span className="text-xs text-slate-500 ml-2">{r.reason}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => resolveReport(r.id, 'resolved')}
                      disabled={r.status !== 'pending'}
                    >
                      Resolve
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => resolveReport(r.id, 'dismissed')}
                      disabled={r.status !== 'pending'}
                    >
                      Dismiss
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'logs' && (
        <div className="glass-card overflow-hidden">
          <div className="p-4 border-b border-slate-800">
            <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-wider">Moderation Logs</h2>
          </div>
          <div className="divide-y divide-slate-800/50">
            {logs.length === 0 ? (
              <div className="p-8 text-center text-slate-500">No moderation logs.</div>
            ) : (
              logs.map((l) => (
                <div key={l.id} className="p-4">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-medium text-purple-400">{l.action}</span>
                    <span className="text-[10px] text-slate-500">{new Date(l.created_at).toLocaleString()}</span>
                  </div>
                  <p className="text-xs text-slate-400">{l.reason || 'No reason provided'}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ title, value, icon, color }: { title: string; value: number; icon: React.ReactNode; color: string }) {
  return (
    <div className="p-4 rounded-2xl bg-slate-900/50 border border-slate-800/50">
      <div className="flex items-center gap-2 mb-2">
        {icon}
        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{title}</span>
      </div>
      <div className="text-2xl font-bold text-white">{value}</div>
    </div>
  );
}
