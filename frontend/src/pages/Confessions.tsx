import { useState, useEffect, useCallback } from 'react';
import { ShieldAlert, Flag, MessageCircle } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { db } from '@/services/supabaseService';
import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';

export function Confessions() {
  const { identity, isAuthenticated, isLoading } = useAuth();
  const [confessions, setConfessions] = useState<any[]>([]);
  const [content, setContent] = useState('');
  const [isPosting, setIsPosting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isAuthenticated && !isLoading) {
      void loadConfessions();
    }
  }, [isAuthenticated, isLoading]);

  const loadConfessions = useCallback(async () => {
    try {
      const rooms = await db.listRooms();
      const confRoom = rooms.find((r) => r.type === 'confessions');
      if (confRoom) {
        const { messages } = await db.getMessages(confRoom.id);
        setConfessions(messages);
      }
    } catch (err) {
      console.error('Failed to load confessions:', err);
    }
  }, []);

  const postConfession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() || !identity) return;
    setIsPosting(true);
    try {
      // Find the confessions room
      const rooms = await db.listRooms();
      const confRoom = rooms.find((r) => r.type === 'confessions');
      if (!confRoom) throw new Error('Confessions room not found');

      const message = await db.createMessage(confRoom.id, content.trim());
      setConfessions((prev) => [message, ...prev]);
      setContent('');
    } catch (err: any) {
      setError(err.message || 'Failed to post confession');
    } finally {
      setIsPosting(false);
    }
  };

  const handleReport = async (messageId: string, reason: string) => {
    if (!identity) return;
    try {
      await db.createReport({
        reason,
        message_id: messageId,
        description: 'Reported from Campus Confessions',
      });
      alert('Report submitted for review');
    } catch (err: any) {
      alert(err.message || 'Failed to submit report');
    }
  };

  if (isLoading || !identity) return null;

  return (
    <div className="p-6 md:p-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-purple-400" />
            Campus Confessions
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Share thoughts anonymously. All posts are moderated.
          </p>
        </div>
      </div>

      <div className="glass-card p-5">
        <form onSubmit={postConfession} className="space-y-3">
          <div className="relative">
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="What's on your mind? Share anonymously…"
              rows={4}
              className="w-full px-4 py-3 bg-slate-900/50 border border-slate-700 rounded-xl text-slate-200 placeholder-slate-500 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 resize-none"
              maxLength={1000}
            />
            <div className="absolute bottom-2 right-2 text-xs text-slate-500">
              {content.length}/1000
            </div>
          </div>
          <Button type="submit" isLoading={isPosting} disabled={!content.trim() || isPosting} variant="primary">
            <MessageCircle className="w-4 h-4 mr-2" /> Post Confession
          </Button>
          {error && (
            <p className="text-sm text-red-400">{error}</p>
          )}
        </form>
      </div>

      <div className="glass-card overflow-hidden">
        <div className="p-4 border-b border-slate-800">
          <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-wider">Recent Confessions</h2>
        </div>
        <div className="divide-y divide-slate-800/50">
          {confessions.length === 0 ? (
            <div className="p-8 text-center text-slate-500">
              No confessions yet. Be the first to share.
            </div>
          ) : (
            confessions.map((confession) => (
              <div key={confession.id} className="p-4 group hover:bg-slate-800/30 transition-colors">
                <div className="flex items-start gap-3">
                  <Avatar
                    character={
                      confession.sender?.character ||
                      ({ name: 'User', display_name: 'User', avatar_url: '' } as any)
                    }
                    size="sm"
                  />
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-medium text-purple-400">
                        {confession.sender?.character?.name || 'Anonymous'}
                      </span>
                      <span className="text-[10px] text-slate-500">
                        {confession.sender?.department} • {confession.sender?.academic_year}
                      </span>
                    </div>
                    <p className="text-sm text-slate-200 leading-relaxed">
                      {confession.content}
                    </p>
                    <div className="mt-2 flex items-center gap-4 text-xs text-slate-500">
                      <span>{new Date(confession.created_at).toLocaleDateString()}</span>
                      <button
                        onClick={() => handleReport(confession.id, 'Inappropriate content')}
                        className="flex items-center gap-1 text-red-400 hover:text-red-300"
                      >
                        <Flag className="w-3 h-3" /> Report
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="mt-6 p-4 rounded-xl bg-slate-900/30 border border-slate-800/50 text-sm text-slate-400">
        <p className="mb-2">
          <strong>Community Guidelines:</strong> Keep confessions respectful and constructive. No hate speech, harassment, or personal attacks.
        </p>
        <p>Reported content is reviewed by administrators. Repeated violations may result in account suspension.</p>
      </div>
    </div>
  );
}
