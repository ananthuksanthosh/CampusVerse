import { useState, useEffect, useCallback } from 'react';
import { Megaphone } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { db } from '@/services/supabaseService';
import { Input } from '@/components/Input';
import { Button } from '@/components/Button';
import type { Announcement } from '@/types';

export function Announcements() {
  const { identity, isAuthenticated, isLoading, isAdmin } = useAuth();
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [isLoadingList, setIsLoadingList] = useState(true);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');

  useEffect(() => {
    if (isAuthenticated && !isLoading) {
      void loadAnnouncements();
    }
  }, [isAuthenticated, isLoading]);

  const loadAnnouncements = useCallback(async () => {
    try {
      setIsLoadingList(true);
      const anns = await db.listAnnouncements(true);
      setAnnouncements(anns);
    } catch (err) {
      console.error('Failed to load announcements:', err);
    } finally {
      setIsLoadingList(false);
    }
  }, []);

  const createAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    try {
      await db.createAnnouncement({ title, content: content.trim(), published: true });
      setTitle('');
      setContent('');
      await loadAnnouncements();
    } catch (err: any) {
      alert(err.message || 'Failed to publish announcement');
    }
  };

  if (isLoading || !identity) return null;

  return (
    <div className="p-6 md:p-8 space-y-6">
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 bg-purple-500/20 rounded-xl flex items-center justify-center text-purple-400">
          <Megaphone className="w-5 h-5" />
        </div>
        <h1 className="text-2xl font-bold text-white">Campus Announcements</h1>
      </div>

      <div className="glass-card overflow-hidden">
        <div className="p-4 border-b border-slate-800">
          <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-wider">Official Announcements</h2>
        </div>
        <div className="divide-y divide-slate-800/50">
          {announcements.length === 0 ? (
            <div className="p-8 text-center text-slate-500">
              <p>No announcements at the moment.</p>
            </div>
          ) : (
            announcements.map((ann) => (
              <div key={ann.id} className="p-4 border-b border-slate-800/50 last:border-0">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-sm font-semibold text-white">{ann.title}</h3>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-purple-500/20 text-purple-400">
                    Official
                  </span>
                </div>
                <p className="text-sm text-slate-300 leading-relaxed">{ann.content}</p>
                <div className="mt-2 flex items-center gap-3 text-xs text-slate-500">
                  <span>{new Date(ann.created_at).toLocaleDateString()}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {isAdmin && (
        <div className="glass-card p-5">
          <h2 className="text-sm font-semibold text-slate-300 mb-4 uppercase tracking-wider">Create Announcement</h2>
          <form onSubmit={createAnnouncement} className="space-y-3">
            <Input label="Title" value={title} onChange={(e) => setTitle(e.target.value)} />
            <Input label="Content" value={content} onChange={(e) => setContent(e.target.value)} />
            <Button type="submit" variant="primary">Publish Announcement</Button>
          </form>
        </div>
      )}
    </div>
  );
}
