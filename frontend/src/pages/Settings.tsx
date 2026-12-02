import { useState, useEffect, useCallback } from 'react';
import { User, Shield, Palette, LogOut, Layout } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/Button';

export function Settings() {
  const { identity, isAuthenticated, isLoading, signOut } = useAuth();
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  useEffect(() => {
    const saved = localStorage.getItem('campusverse-theme') as 'dark' | 'light' | null;
    if (saved) setTheme(saved);
    document.documentElement.setAttribute('data-theme', theme || 'dark');
  }, []);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    localStorage.setItem('campusverse-theme', next);
    document.documentElement.setAttribute('data-theme', next || 'dark');
  };

  if (isLoading || !identity) return null;

  return (
    <div className="p-6 md:p-8 space-y-6">
      <h1 className="text-2xl font-bold text-white">Settings</h1>

      <div className="glass-card p-6">
        <h2 className="text-sm font-semibold text-slate-300 mb-6 uppercase tracking-wider">Appearance</h2>
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 text-sm text-slate-300">
              <Palette className="w-5 h-5 text-purple-400" />
              <span>Theme</span>
            </div>
            <p className="text-xs text-slate-500 mt-1">Switch between dark and light mode</p>
          </div>
          <button
            onClick={toggleTheme}
            className="w-14 h-7 bg-slate-700 rounded-full relative transition-colors"
          >
            <div
              className={`w-5 h-5 rounded-full bg-white absolute top-1 ${
                theme === 'dark' ? 'right-1' : 'left-1'
              } transition-transform duration-300`}
            />
          </button>
        </div>
      </div>

      <div className="glass-card p-6">
        <h2 className="text-sm font-semibold text-slate-300 mb-6 uppercase tracking-wider">Your Identity</h2>
        <div className="grid md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-xs font-medium text-slate-500 uppercase tracking-wider">Character Name</label>
            <div className="flex items-center gap-3">
              <AvatarSmall
                character={identity.character || { name: 'User', display_name: 'User', avatar_url: '' }}
              />
              <span className="text-sm font-medium text-white">{identity.character?.name}</span>
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-xs font-medium text-slate-500 uppercase tracking-wider">Department</label>
            <span className="text-sm text-slate-300">{identity.department}</span>
          </div>
          <div className="space-y-2">
            <label className="text-xs font-medium text-slate-500 uppercase tracking-wider">Academic Year</label>
            <span className="text-sm text-slate-300">{identity.academic_year}</span>
          </div>
          <div className="space-y-2">
            <label className="text-xs font-medium text-slate-500 uppercase tracking-wider">Role</label>
            <span className={`text-sm font-medium ${identity.character ? 'text-slate-300' : 'text-slate-300'}`}>
              Student
            </span>
          </div>
        </div>
        <div className="mt-6 pt-4 border-t border-slate-800/50">
          <p className="text-xs text-slate-500 mb-3">
            Your identity is pseudonymous. Real names and emails are never shown to other users.
          </p>
          <Button variant="danger" onClick={signOut}>
            <LogOut className="w-4 h-4 mr-2" /> Sign Out
          </Button>
        </div>
      </div>
    </div>
  );
}

function AvatarSmall({ character }: { character: any }) {
  const initials = character.name
    .split(' ')
    .map((w: string) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
  return (
    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center text-white text-xs font-bold shadow overflow-hidden border border-slate-800">
      {initials}
    </div>
  );
}
