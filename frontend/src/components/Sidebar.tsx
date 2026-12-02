import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Home,
  Hash,
  Mic,
  MessageCircle,
  ShieldAlert,
  Megaphone,
  Users,
  LayoutDashboard,
  Settings,
  LogOut,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/utils/cn';
import { Button } from './Button';

const NAV_ITEMS = [
  { key: 'members', label: 'Online Members', icon: Users, href: '/dashboard/members' },
  { key: 'dashboard', label: 'General Chat', icon: Home, href: '/dashboard' },
  { key: 'groups', label: 'Groups', icon: Hash, href: '/dashboard/department' },
  { key: 'confessions', label: 'Campus Confessions', icon: ShieldAlert, href: '/dashboard/confessions' },
  { key: 'announcements', label: 'Announcements', icon: Megaphone, href: '/dashboard/announcements' },
];

const ADMIN_ITEMS = [
  { key: 'admin', label: 'Admin Dashboard', icon: LayoutDashboard, href: '/admin' },
  { key: 'settings', label: 'Settings', icon: Settings, href: '/dashboard/settings' },
];

const STUDENT_ITEMS = [
  { key: 'settings', label: 'Settings', icon: Settings, href: '/dashboard/settings' },
];

export function Sidebar({ isAdmin }: { isAdmin?: boolean }) {
  const { signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const items = [...NAV_ITEMS, ...(isAdmin ? ADMIN_ITEMS : STUDENT_ITEMS)];

  const handleLogout = async () => {
    await signOut();
    navigate('/');
  };

  return (
    <aside className="hidden md:flex flex-col w-80 border-r border-slate-800 bg-navy-900/80 backdrop-blur-sm">
      <div className="p-6 flex items-center gap-2 border-b border-slate-800">
        <div className="w-8 h-8 bg-gradient-to-br from-purple-600 to-blue-600 rounded-xl flex items-center justify-center text-white font-bold">
          CV
        </div>
        <span className="text-xl font-bold text-white tracking-tight">CampusVerse</span>
      </div>

      <nav className="flex-1 overflow-y-auto p-4 space-y-1">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.href === '/dashboard'
              ? location.pathname === '/dashboard'
              : location.pathname === item.href || location.pathname.startsWith(item.href + '/');
          return (
            <Link
              key={item.key}
              to={item.href}
              className={cn(
                'flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors',
                isActive
                  ? 'bg-purple-600/20 text-purple-300 border border-purple-500/30'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-white'
              )}
            >
              <Icon className="w-5 h-5" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-800">
        <Button
          variant="danger"
          size="sm"
          className="w-full"
          onClick={handleLogout}
        >
          <LogOut className="w-4 h-4 mr-2" /> Sign out
        </Button>
      </div>
    </aside>
  );
}
