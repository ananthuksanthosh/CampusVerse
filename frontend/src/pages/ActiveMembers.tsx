import { useState, useEffect, useCallback } from 'react';
import { Search, Users, Clock, GraduationCap } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { db } from '@/services/supabaseService';
import { Avatar } from '@/components/Avatar';
import type { AnonymousIdentity } from '@/types';

export function ActiveMembers() {
  const { identity, isAuthenticated, isLoading } = useAuth();

  const [members, setMembers] = useState<AnonymousIdentity[]>([]);
  const [filter, setFilter] = useState<'all' | 'dept' | 'year' | 'online'>('all');
  const [search, setSearch] = useState('');
  const [isLoadingMembers, setIsLoadingMembers] = useState(true);

  const loadMembers = useCallback(async () => {
    try {
      const users = await db.listUsers();
      setMembers(users);
    } catch (err) {
      console.error('Failed to load members:', err);
    } finally {
      setIsLoadingMembers(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated && !isLoading) {
      void loadMembers();
    }
  }, [isAuthenticated, isLoading, loadMembers]);

  const myDept = identity?.department;
  const myYear = identity?.academic_year;

  const filtered = members
    .filter((m) => {
      if (search) {
        return m.character?.name.toLowerCase().includes(search.toLowerCase());
      }
      switch (filter) {
        case 'dept':
          return m.department === myDept;
        case 'year':
          return m.academic_year === myYear;
        case 'online':
          return m.is_active;
        default:
          return true;
      }
    })
    .sort((a, b) => (b.is_active ? 1 : 0) - (a.is_active ? 1 : 0));

  const onlineCount = members.filter((m) => m.is_active).length;

  if (isLoading || !identity) return null;

  return (
    <div className="p-6 md:p-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Online Members</h1>
          <p className="text-slate-400 text-sm">
            {onlineCount} of {members.length} students currently online
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search by character name…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 pr-4 py-2.5 bg-slate-900/50 border border-slate-700 rounded-lg text-sm text-slate-200 focus:outline-none focus:border-purple-500 w-64"
            />
          </div>
          <button
            onClick={() =>
              setFilter((f) =>
                f === 'all' ? 'dept' : f === 'dept' ? 'year' : f === 'year' ? 'online' : 'all'
              )
            }
            className="px-3 py-2.5 bg-slate-800 border border-slate-700 rounded-lg text-slate-300 hover:text-white hover:bg-slate-700 transition-colors"
            title="Filter"
          >
            <FilterIcon className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          title="Total Registered"
          value={members.length}
          icon={<UsersIcon className="w-5 h-5" />}
          color="text-slate-400"
        />
        <StatCard
          title="Online Now"
          value={onlineCount}
          icon={<ClockIcon className="w-5 h-5 text-green-400" />}
          color="text-green-400"
        />
        <StatCard
          title="My Dept Online"
          value={members.filter((m) => m.department === myDept && m.is_active).length}
          icon={<GraduationCapIcon className="w-5 h-5 text-blue-400" />}
          color="text-blue-400"
        />
        <StatCard
          title="My Year Online"
          value={members.filter((m) => m.academic_year === myYear && m.is_active).length}
          icon={<UsersIcon className="w-5 h-5 text-purple-400" />}
          color="text-purple-400"
        />
      </div>

      <div className="glass-card overflow-hidden">
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <span className="text-sm font-semibold text-slate-300">Campus Members</span>
          <span className="text-xs text-slate-500">{filtered.length} shown</span>
        </div>
        <div className="divide-y divide-slate-800/50">
          {filtered.length === 0 ? (
            <div className="p-8 text-center text-slate-500">
              No members found matching your criteria.
            </div>
          ) : (
            filtered.map((member) => (
              <div
                key={member.id}
                className="p-4 flex items-center justify-between group hover:bg-slate-800/30 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <Avatar
                    character={
                      member.character ||
                      ({ name: 'User', display_name: 'User', avatar_url: '' } as any)
                    }
                    size="md"
                  />
                  <div>
                    <div className="text-sm font-medium text-white">
                      {member.character?.name}
                    </div>
                    <div className="text-xs text-slate-500 flex items-center gap-1">
                      {member.department} • {member.academic_year}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <div
                    className={`w-2 h-2 rounded-full transition-colors ${
                      member.is_active
                        ? 'bg-green-400 animate-pulse'
                        : 'bg-slate-600'
                    }`}
                  />
                  <span className="text-xs font-medium">
                    {member.is_active ? 'Online' : 'Offline'}
                  </span>
                  {!member.is_active && (
                    <span className="text-[10px] text-slate-500 ml-1">
                      {new Date(member.last_active_at || 0).toLocaleDateString()}
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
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

function FilterIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"
      />
    </svg>
  );
}

function UsersIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6.426M12 4.354q4.784 0 7.797.796M9.093 8.625q-.794 2.237-1.294 4.743M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
      />
    </svg>
  );
}

function ClockIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
      />
    </svg>
  );
}

function GraduationCapIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        d="M16 7v4m0 0H6m10-4v4m6-4a9 9 0 11-18 0 9 9 0 0118 0z"
      />
    </svg>
  );
}
