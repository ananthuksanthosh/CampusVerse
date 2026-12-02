import { useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRealtime } from '@/context/SocketContext';
import { db } from '@/services/supabaseService';
import { MessageBubble } from '@/components/MessageBubble';
import { cn } from '@/utils/cn';
import { Button } from '@/components/Button';
import { supabase } from '@/lib/supabase';
import type { ChatRoom, Message } from '@/types';

const ROOM_LABELS: Record<string, string> = {
  general: 'General Campus Chat',
  department: 'Department Chat',
  year: 'Year-wise Chat',
  department_year: 'Department + Year',
  confessions: 'Campus Confessions',
  announcements: 'Announcements',
};

export function Dashboard() {
  const { identity, isAuthenticated, isLoading } = useAuth();
  const {
    isConnected,
    subscribeToRoom,
    sendTyping,
  } = useRealtime();

  const [rooms, setRooms] = useState<ChatRoom[]>([]);
  const [activeRoom, setActiveRoom] = useState<ChatRoom | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const currentRoomIdRef = useRef<string | null>(null);
  const typingChannelRef = useRef<any>(null);

  const loadRooms = useCallback(async () => {
    try {
      const r = await db.listRooms();
      setRooms(r);
      if (r.length > 0) {
        const initial = r[0];
        setActiveRoom(initial);
        await loadMessages(initial.id);
        subscribeToRoom(initial.id, handleNewMessage);
        currentRoomIdRef.current = initial.id;
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load rooms');
    }
  }, [subscribeToRoom]);

  const loadMessages = useCallback(async (id: string) => {
    try {
      const { messages: msgs } = await db.getMessages(id);
      setMessages(msgs.reverse());
    } catch (err: any) {
      setError(err.message || 'Failed to load messages');
    }
  }, []);

  const handleNewMessage = (payload: any) => {
    if (payload.new?.room_id === activeRoom?.id) {
      const newMsg = {
        id: payload.new.id,
        room_id: payload.new.room_id,
        sender_id: payload.new.sender_id,
        sender: payload.new.sender,
        content: payload.new.content,
        reply_to_id: payload.new.reply_to_id,
        edited: payload.new.edited,
        edited_at: payload.new.edited_at,
        deleted: payload.new.deleted,
        deleted_at: payload.new.deleted_at,
        created_at: payload.new.created_at,
        reactions: [],
        replies: [],
      };
      setMessages((prev) => [...prev, newMsg]);
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const switchRoom = async (room: ChatRoom) => {
    if (typingChannelRef.current) {
      supabase.removeChannel(typingChannelRef.current);
    }
    setActiveRoom(room);
    setMessages([]);
    setError('');
    await loadMessages(room.id);
    subscribeToRoom(room.id, handleNewMessage);
    currentRoomIdRef.current = room.id;

    // Subscribe to typing broadcasts for this room
    const ch = supabase.channel(`typing:${room.id}`);
    ch.on('broadcast', { event: 'typing:start' }, (payload: any) => {
      if (payload.payload.identityId !== identity?.id && payload.payload.roomId === room.id) {
        setTypingUsers((prev) =>
          prev.includes(payload.payload.characterName)
            ? prev
            : [...prev, payload.payload.characterName]
        );
        setTimeout(() => {
          setTypingUsers((prev) => prev.filter((n) => n !== payload.payload.characterName));
        }, 3000);
      }
    });
    ch.on('broadcast', { event: 'typing:stop' }, (payload: any) => {
      if (payload.payload.roomId === room.id) {
        setTypingUsers((prev) => prev.filter((n) => n !== payload.payload.characterName));
      }
    });
    ch.subscribe();
    typingChannelRef.current = ch;
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || !identity || !activeRoom) return;
    setSending(true);
    try {
      const message = await db.createMessage(activeRoom.id, input.trim());
      setMessages((prev) => [...prev, message]);
      setInput('');
    } catch (err: any) {
      setError(err.message || 'Failed to send message');
    } finally {
      setSending(false);
    }
  };

  const handleTyping = useCallback(
    (start: boolean) => {
      if (activeRoom) sendTyping(activeRoom.id, start);
    },
    [activeRoom, sendTyping]
  );

  useEffect(() => {
    if (isAuthenticated && !isLoading) {
      void loadRooms();
    }
  }, [isAuthenticated, isLoading, loadRooms]);

  useEffect(() => {
    return () => {
      if (typingChannelRef.current) {
        supabase.removeChannel(typingChannelRef.current);
      }
    };
  }, []);

  if (isLoading || !identity) return null;

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto p-6 md:p-8">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">
              {activeRoom ? ROOM_LABELS[activeRoom.type] || activeRoom.name : 'Select a room'}
            </h1>
            <p className="text-slate-400 text-sm">
              {activeRoom?.description || 'Campus community discussion'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`px-2 py-1 rounded-full text-xs font-medium border ${
                isConnected
                  ? 'bg-green-500/20 text-green-400 border-green-500/30'
                  : 'bg-slate-700/30 text-slate-400 border-slate-700'
              }`}
            >
              {isConnected ? '● Live' : '○ Reconnecting'}
            </span>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
            {error}
          </div>
        )}

        <div className="mb-6 flex flex-wrap gap-2">
          {rooms.map((room) => (
            <button
              key={room.id}
              onClick={() => switchRoom(room)}
              className={cn(
                'px-4 py-2 rounded-xl text-sm font-medium transition-all border',
                activeRoom?.id === room.id
                  ? 'bg-purple-600/20 text-purple-300 border-purple-500/40 shadow-[0_0_15px_rgba(168,85,247,0.2)]'
                  : 'bg-slate-800/50 text-slate-400 border-slate-700 hover:bg-slate-700 hover:text-white hover:border-slate-600'
              )}
            >
              {room.name}
            </button>
          ))}
        </div>

        <div className="space-y-1 mb-8">
          {messages.length === 0 && (
            <div className="text-center py-10 text-slate-500">
              No messages yet. Start the conversation!
            </div>
          )}
          {messages.map((msg) => (
            <div key={msg.id} className="animate-fade-in">
              <MessageBubble message={msg} isOwn={msg.sender_id === identity.id} />
            </div>
          ))}
          {typingUsers.length > 0 && (
            <div className="flex items-center gap-2 text-xs text-slate-500 italic mb-2">
              {typingUsers.join(', ')}
              {typingUsers.length === 1 ? ' is typing...' : ' are typing...'}
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        <div className="sticky bottom-6 pt-4">
          <div className="glass-card p-3">
            <form onSubmit={sendMessage} className="flex items-end gap-2">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onFocus={() => handleTyping(true)}
                onBlur={() => handleTyping(false)}
                placeholder="Type a message…"
                className="flex-1 min-h-[44px] max-h-[120px] bg-transparent border-none text-slate-200 placeholder-slate-500 resize-none focus:outline-none leading-relaxed"
                rows={1}
              />
              <Button type="submit" isLoading={sending} disabled={!input.trim()} variant="primary" size="sm">
                Send
              </Button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
