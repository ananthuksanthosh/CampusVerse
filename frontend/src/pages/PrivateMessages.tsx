import { useState, useEffect, useCallback, useRef } from 'react';
import { MessageCircle, Search, User, Clock } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { db } from '@/services/supabaseService';
import { Avatar } from '@/components/Avatar';
import { Input } from '@/components/Input';
import { Button } from '@/components/Button';
import { cn } from '@/utils/cn';
import { supabase } from '@/lib/supabase';

export function PrivateMessages() {
  const { identity, isAuthenticated, isLoading } = useAuth();
  const [conversations, setConversations] = useState<any[]>([]);
  const [activeConv, setActiveConv] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [input, setInput] = useState('');
  const [search, setSearch] = useState('');
  const [isLoadingConv, setIsLoadingConv] = useState(true);
  const dmChannelRef = useRef<any>(null);

  useEffect(() => {
    if (isAuthenticated && !isLoading) {
      void loadConversations();
    }
  }, [isAuthenticated, isLoading]);

  const loadConversations = useCallback(async () => {
    try {
      // Get conversations the user is a member of
      const { data: members } = await supabase
        .from('private_conversation_members')
        .select(`
          *,
          conversation:private_conversations(*),
          user:anonymous_identities(*)
        `)
        .order('joined_at', { ascending: false });

      if (!members) {
        setConversations([]);
        return;
      }

      // Filter to user's own memberships and build conversation list
      const { data: { user } } = await supabase.auth.getUser();
      const { data: myIdentity } = await supabase
        .from('anonymous_identities')
        .select('id')
        .eq('user_id', user?.id)
        .single();

      const convos = members
        .filter((m: any) => m.user_id === myIdentity?.id)
        .map((m: any) => ({
          id: m.conversation.id,
          otherUser: m.conversation.private_conversation_members?.find(
            (pm: any) => pm.user_id !== myIdentity?.id
          )?.user,
          lastMessage: m.conversation.name || 'No messages yet',
          time: m.conversation.updated_at,
        }));

      setConversations(convos);
    } catch (err) {
      console.error('Failed to load conversations:', err);
    } finally {
      setIsLoadingConv(false);
    }
  }, []);

  const loadMessages = useCallback(async (conversationId: string) => {
    try {
      const { data } = await supabase
        .from('direct_messages')
        .select(`
          *,
          sender:anonymous_identities(character:characters(name, display_name, avatar_url))
        `)
        .eq('conversation_id', conversationId)
        .eq('deleted', false)
        .order('created_at', { ascending: true });

      setMessages(data || []);
    } catch (err) {
      console.error('Failed to load messages:', err);
    }
  }, []);

  const sendDM = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || !activeConv || !identity) return;

    try {
      const { data: { user } } = await supabase.auth.getUser();
      const { data: myIdentity } = await supabase
        .from('anonymous_identities')
        .select('id')
        .eq('user_id', user?.id)
        .single();

      const { error } = await supabase
        .from('direct_messages')
        .insert({
          conversation_id: activeConv.id,
          sender_id: myIdentity?.id,
          content: input.trim(),
        });

      if (error) throw error;
      setInput('');
    } catch (err: any) {
      console.error('Failed to send DM:', err.message);
    }
  };

  useEffect(() => {
    if (activeConv) {
      void loadMessages(activeConv.id);
    }
    return () => {
      if (dmChannelRef.current) {
        supabase.removeChannel(dmChannelRef.current);
      }
    };
  }, [activeConv]);

  useEffect(() => {
    if (activeConv) {
      const ch = supabase
        .channel(`dm:${activeConv.id}`)
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'direct_messages',
            filter: `conversation_id=eq.${activeConv.id}`,
          },
          (payload: any) => {
            setMessages((prev) => [...prev, payload.new]);
          }
        )
        .subscribe();
      dmChannelRef.current = ch;
    }
    return () => {
      if (dmChannelRef.current) {
        supabase.removeChannel(dmChannelRef.current);
      }
    };
  }, [activeConv]);

  if (isLoading || !identity) return null;

  return (
    <div className="flex flex-col h-full">
      <div className="p-6 md:p-8 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-blue-500/20 rounded-xl flex items-center justify-center text-blue-400">
            <MessageCircle className="w-5 h-5" />
          </div>
          <h1 className="text-2xl font-bold text-white">Private Messages</h1>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        <div className="w-80 border-r border-slate-800 bg-navy-900/50 flex flex-col">
          <div className="p-4 border-b border-slate-800">
            <Input
              placeholder="Search conversations…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {conversations.length === 0 ? (
              <div className="text-center py-10 text-slate-500">
                <User className="w-8 h-8 mx-auto mb-3 text-slate-600" />
                <p className="text-sm">No conversations yet</p>
                <p className="text-xs text-slate-600 mt-1">Start a private chat with a classmate</p>
              </div>
            ) : (
              conversations
                .filter((c) =>
                  c.otherUser?.name.toLowerCase().includes(search.toLowerCase())
                )
                .map((conv) => (
                  <div
                    key={conv.id}
                    onClick={() => setActiveConv(conv)}
                    className={`p-3 rounded-xl cursor-pointer transition-colors ${
                      activeConv?.id === conv.id
                        ? 'bg-purple-600/20 border border-purple-500/30'
                        : 'hover:bg-slate-800/30 border-transparent'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Avatar
                        character={
                          conv.otherUser?.character ||
                          ({ name: 'User', display_name: 'User', avatar_url: '' } as any)
                        }
                        size="sm"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium text-white truncate">
                          {conv.otherUser?.name}
                        </div>
                        <div className="text-xs text-slate-500 truncate">
                          {conv.lastMessage}
                        </div>
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {new Date(conv.time).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                ))
            )}
          </div>
        </div>

        <div className="flex-1 flex flex-col bg-navy-950 relative">
          {!activeConv ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-500">
              <User className="w-12 h-12 mb-3" />
              <h2 className="text-sm font-medium text-white">Select a conversation</h2>
              <p className="text-xs text-slate-600 mt-1">Private messages are between you and the other student.</p>
            </div>
          ) : (
            <div className="flex flex-col h-full">
              <div className="p-4 border-b border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Avatar
                    character={
                      activeConv.otherUser?.character ||
                      ({ name: 'User', display_name: 'User', avatar_url: '' } as any)
                    }
                    size="md"
                  />
                  <div>
                    <div className="text-sm font-bold text-white">
                      {activeConv.otherUser?.name}
                    </div>
                    <div className="flex items-center gap-1 text-xs">
                      <span className="w-1.5 h-1.5 rounded-full bg-green-400" />
                      <span className="text-slate-400">Online</span>
                    </div>
                  </div>
                </div>
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {messages.length === 0 ? (
                  <div className="text-center py-20 text-slate-500">
                    <MessageCircle className="w-8 h-8 mx-auto mb-3" />
                    <p className="text-sm">Start the conversation</p>
                  </div>
                ) : (
                  messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex ${
                        msg.sender_id === identity.id ? 'justify-end' : 'justify-start'
                      } my-2`}
                    >
                      <div
                        className={cn(
                          'px-4 py-3 rounded-2xl shadow-sm max-w-[80%]',
                          msg.sender_id === identity.id
                            ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white ml-auto rounded-tr-none'
                            : 'bg-slate-800 border border-slate-700 text-slate-200 mr-auto rounded-tl-none'
                        )}
                      >
                        <p className="text-sm">{msg.content}</p>
                        <span className="text-[10px] block mt-1">
                          {msg.sender_id === identity.id ? 'text-white/70 text-right' : 'text-slate-500'}
                          {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
              <div className="p-3 border-t border-slate-800/50 bg-navy-900/80 backdrop-blur">
                <form onSubmit={sendDM} className="flex items-end gap-2">
                  <textarea
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Type a message…"
                    rows={1}
                    className="flex-1 min-h-[44px] bg-transparent border-none text-slate-200 placeholder-slate-500 resize-none focus:outline-none"
                  />
                  <Button type="submit" disabled={!input.trim()} variant="primary" size="sm">
                    Send
                  </Button>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
