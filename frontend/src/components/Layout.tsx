import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { ReactNode } from 'react';

export function Layout({ children }: { children?: ReactNode }) {
  return (
    <div className="min-h-screen bg-navy-950 text-slate-200">
      <Header />
      <div className="md:flex">
        <Sidebar />
        <main className="flex-1 w-full">
          {children || <Outlet />}
        </main>
      </div>
    </div>
  );
}
