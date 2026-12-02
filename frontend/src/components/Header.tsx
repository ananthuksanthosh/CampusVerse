import { Sun, Moon, Menu, Search } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Link, useLocation } from 'react-router-dom';
import { useState } from 'react';

export function Header() {
  const { identity, isAdmin } = useAuth();
  const [isDark, setIsDark] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();

  const theme = isDark ? 'dark' : 'light';

  return (
    <>
    <header className="md:hidden flex items-center justify-between px-4 py-3 bg-navy-900/80 border-b border-slate-800 sticky top-0 z-50 backdrop-blur">
      <button className="text-slate-300 hover:text-white" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
        <Menu className="w-6 h-6" />
      </button>

      <div className="flex items-center gap-2">
        <div className="w-7 h-7 bg-gradient-to-br from-purple-600 to-blue-600 rounded-lg flex items-center justify-center text-white font-bold text-xs">
          CV
        </div>
        <span className="hidden sm:inline text-sm font-bold text-white tracking-tight">CampusVerse</span>
      </div>

      <div className="flex items-center gap-2">
        <button
          className="text-slate-300 hover:text-white"
          title="Toggle theme"
          onClick={() => setIsDark(!isDark)}
        >
          {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
        </button>
        <Link to="/dashboard" className="text-xs font-medium text-purple-400 hover:text-purple-300">
          {theme === 'dark' ? 'Dark mode' : 'Light mode'}
        </Link>
      </div>
    </header>

    <div className={`fixed inset-0 z-40 bg-navy-950/90 backdrop-blur-md md:hidden transform transition-transform duration-300 ${
      mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
    }`}>
      <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
        <span className="font-bold text-white text-lg">CampusVerse</span>
        <button className="text-slate-400 hover:text-white" onClick={() => setMobileMenuOpen(false)}>
          <Moon className="w-6 h-6" />
        </button>
      </div>
      <nav className="p-6 space-y-2">
        <Link to="/dashboard/members" className="block px-4 py-3 rounded-xl text-sm font-medium text-slate-300 hover:bg-slate-800 hover:text-white">
          Online Members
        </Link>
        <Link to="/dashboard" className="block px-4 py-3 rounded-xl text-sm font-medium text-slate-300 hover:bg-slate-800 hover:text-white">
          General Chat
        </Link>
        <Link to="/dashboard/department" className="block px-4 py-3 rounded-xl text-sm font-medium text-slate-300 hover:bg-slate-800 hover:text-white">
          Groups
        </Link>
        <Link to="/dashboard/confessions" className="block px-4 py-3 rounded-xl text-sm font-medium text-slate-300 hover:bg-slate-800 hover:text-white">
          Campus Confessions
        </Link>
        <Link to="/dashboard/announcements" className="block px-4 py-3 rounded-xl text-sm font-medium text-slate-300 hover:bg-slate-800 hover:text-white">
          Announcements
        </Link>
        {isAdmin && (
          <Link to="/admin" className="block px-4 py-3 rounded-xl text-sm font-medium text-purple-400 hover:bg-purple-500/10">
            Admin Dashboard
          </Link>
        )}
        <Link to="/dashboard/settings" className="block px-4 py-3 rounded-xl text-sm font-medium text-slate-300 hover:bg-slate-800 hover:text-white">
          Settings
        </Link>
      </nav>
    </div>
    </>
  );
}
