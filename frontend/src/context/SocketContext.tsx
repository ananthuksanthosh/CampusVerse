import { createContext, useContext, useEffect, useRef, useState, useCallback, ReactNode } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from './AuthContext';

interface RealtimeContextType {
  isConnected: boolean;
  subscribeToRoom: (roomId: string, cb: (payload: any) => void) => void;
  unsubscribeFromRoom: (roomId: string) => void;
  subscribeToPresence: (cb: (payload: any) => void) => void;
  unsubscribeFromPresence: () => void;
  subscribeToDirectMessages: (conversationId: string, cb: (payload: any) => void) => void;
  unsubscribeFromDirectMessages: (conversationId: string) => void;
  sendTyping: (roomId: string, start: boolean) => void;
  markIdentityActive: () => Promise<void>;
}

const RealtimeContext = createContext<RealtimeContextType | undefined>(undefined);

export function RealtimeProvider({ children }: { children: ReactNode }) {
  const { identity } = useAuth();
  const channelRefs = useRef<Map<string, any>>(new Map());
  const [isConnected, setIsConnected] = useState(true);

  // Track connection status via a lightweight presence channel
  useEffect(() => {
    const presenceChannel = supabase
      .channel('presence:status')
      .on('postgres_changes', { event: '*', schema: 'public' }, () => {})
      .subscribe((status) => {
        setIsConnected(status === 'SUBSCRIBED');
      });

    return () => {
      supabase.removeChannel(presenceChannel);
    };
  }, []);

  const markIdentityActive = useCallback(async () => {
    if (!identity) return;
    await supabase
      .from('anonymous_identities')
      .update({ is_active: true, last_active_at: new Date().toISOString(), connection_count: 1 })
      .eq('id', identity.id);
  }, [identity]);

  const subscribeToRoom = useCallback(
    (roomId: string, cb: (payload: any) => void) => {
      const channel = supabase
        .channel(`room:${roomId}`)
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'messages',
            filter: `room_id=eq.${roomId}`,
          },
          (payload) => cb({ type: 'message:new', ...payload })
        )
        .on(
          'postgres_changes',
          {
            event: 'UPDATE',
            schema: 'public',
            table: 'messages',
            filter: `room_id=eq.${roomId}`,
          },
          (payload) => cb({ type: 'message:updated', ...payload })
        )
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'message_reactions',
            filter: `message_id=eq.${roomId}`,
          },
          (payload) => cb({ type: 'reaction:new', ...payload })
        )
        .subscribe();

      channelRefs.current.set(`room:${roomId}`, channel);
    },
    []
  );

  const unsubscribeFromRoom = useCallback((roomId: string) => {
    const channel = channelRefs.current.get(`room:${roomId}`);
    if (channel) {
      supabase.removeChannel(channel);
      channelRefs.current.delete(`room:${roomId}`);
    }
  }, []);

  const subscribeToPresence = useCallback((cb: (payload: any) => void) => {
    const channel = supabase
      .channel('presence:identities')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'anonymous_identities',
        },
        (payload) => cb({ type: 'presence:update', ...payload })
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED' && identity) {
          // Track our own presence
          const presenceChannel = supabase.channel(`presence:${identity.id}`);
          presenceChannel
            .on('postgres_changes', { event: '*', schema: 'public' }, () => {})
            .subscribe();
        }
      });

    channelRefs.current.set('presence:identities', channel);
  }, [identity]);

  const unsubscribeFromPresence = useCallback(() => {
    const channel = channelRefs.current.get('presence:identities');
    if (channel) {
      supabase.removeChannel(channel);
      channelRefs.current.delete('presence:identities');
    }
  }, []);

  const subscribeToDirectMessages = useCallback(
    (conversationId: string, cb: (payload: any) => void) => {
      const channel = supabase
        .channel(`dm:${conversationId}`)
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'direct_messages',
            filter: `conversation_id=eq.${conversationId}`,
          },
          (payload) => cb({ type: 'dm:new', ...payload })
        )
        .subscribe();

      channelRefs.current.set(`dm:${conversationId}`, channel);
    },
    []
  );

  const unsubscribeFromDirectMessages = useCallback((conversationId: string) => {
    const channel = channelRefs.current.get(`dm:${conversationId}`);
    if (channel) {
      supabase.removeChannel(channel);
      channelRefs.current.delete(`dm:${conversationId}`);
    }
  }, []);

  const sendTyping = useCallback((roomId: string, start: boolean) => {
    // Typing indicators are sent via a lightweight broadcast on Supabase Realtime
    const channel = supabase.channel(`typing:${roomId}`);
    channel.send({
      type: 'broadcast',
      event: start ? 'typing:start' : 'typing:stop',
      payload: { roomId, identityId: identity?.id, characterName: identity?.character?.name || '', timestamp: new Date().toISOString() },
    });
    // Clean up the ephemeral channel after broadcasting
    setTimeout(() => supabase.removeChannel(channel), 1000);
  }, [identity]);

  const value: RealtimeContextType = {
    isConnected,
    subscribeToRoom,
    unsubscribeFromRoom,
    subscribeToPresence,
    unsubscribeFromPresence,
    subscribeToDirectMessages,
    unsubscribeFromDirectMessages,
    sendTyping,
    markIdentityActive,
  };

  return (
    <RealtimeContext.Provider value={value}>{children}</RealtimeContext.Provider>
  );
}

export function useRealtime() {
  const ctx = useContext(RealtimeContext);
  if (!ctx) {
    throw new Error('useRealtime must be used within a RealtimeProvider');
  }
  return ctx;
}
