import { supabase } from '@/lib/supabase';
import type {
  ChatRoom,
  Message,
  DirectMessage,
  Report,
  Announcement,
  AnonymousIdentity,
  AuthConfig,
} from '@/types';

const PAGE_SIZE = 50;

export const db = {
  // Config
  getConfig: async (): Promise<AuthConfig> => {
    const [depts, years] = await Promise.all([
      supabase.from('departments').select('name').order('name'),
      supabase.from('academic_years').select('name').order('level'),
    ]);
    return {
      departments: depts.data?.map((d) => d.name) || [],
      academic_years: years.data?.map((y) => y.name) || [],
    };
  },

  // Rooms
  listRooms: async (): Promise<ChatRoom[]> => {
    const { data } = await supabase
      .from('chat_rooms')
      .select('*')
      .order('name');
    return data || [];
  },

  getRoom: async (roomId: string): Promise<ChatRoom | null> => {
    const { data } = await supabase
      .from('chat_rooms')
      .select('*')
      .eq('id', roomId)
      .single();
    return data;
  },

  // Messages
  getMessages: async (
    roomId: string,
    cursor?: string
  ): Promise<{ messages: Message[]; nextCursor: string | null }> => {
    let query = supabase
      .from('messages')
      .select(
        `*,
        sender:anonymous_identities(id, character:characters(name, display_name, avatar_url)),
        reactions:message_reactions(emoji, user_id, created_at),
        replies:messages!reply_to_id(*, sender:anonymous_identities(id, character:characters(name, display_name, avatar_url)))`
      )
      .eq('room_id', roomId)
      .eq('deleted', false)
      .order('created_at', { ascending: false })
      .limit(PAGE_SIZE);

    if (cursor) {
      query = query.lt('created_at', cursor);
    }

    const { data, error } = await query;
    if (error) throw error;

    return {
      messages: (data || []).map(normalizeMessage),
      nextCursor: data?.[PAGE_SIZE - 1]?.created_at || null,
    };
  },

  createMessage: async (
    roomId: string,
    content: string,
    replyToId?: string
  ): Promise<Message> => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data: identity } = await supabase
      .from('anonymous_identities')
      .select('id')
      .eq('user_id', user.id)
      .single();

    if (!identity) throw new Error('Identity not found');

    const { data, error } = await supabase
      .from('messages')
      .insert({
        room_id: roomId,
        sender_id: identity.id,
        content,
        reply_to_id: replyToId || null,
      })
      .select(
        `*,
        sender:anonymous_identities(id, character:characters(name, display_name, avatar_url))`
      )
      .single();

    if (error) throw error;
    return normalizeMessage(data);
  },

  updateMessage: async (id: string, content: string): Promise<Message> => {
    const { data, error } = await supabase
      .from('messages')
      .update({ content, edited: true, edited_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return normalizeMessage(data);
  },

  deleteMessage: async (id: string): Promise<void> => {
    const { error } = await supabase
      .from('messages')
      .update({ deleted: true, deleted_at: new Date().toISOString() })
      .eq('id', id);
    if (error) throw error;
  },

  createReaction: async (messageId: string, emoji: string): Promise<void> => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data: identity } = await supabase
      .from('anonymous_identities')
      .select('id')
      .eq('user_id', user.id)
      .single();

    if (!identity) throw new Error('Identity not found');

    const { error } = await supabase
      .from('message_reactions')
      .upsert({ message_id: messageId, user_id: identity.id, emoji });

    if (error) throw error;
  },

  // Reports
  createReport: async (payload: {
    reason: string;
    description?: string;
    reported_user_id?: string;
    message_id?: string;
  }): Promise<Report> => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data: identity } = await supabase
      .from('anonymous_identities')
      .select('id')
      .eq('user_id', user.id)
      .single();

    if (!identity) throw new Error('Identity not found');

    const { data, error } = await supabase
      .from('reports')
      .insert({
        reporter_id: identity.id,
        reported_user_id: payload.reported_user_id || null,
        message_id: payload.message_id || null,
        reason: payload.reason,
        description: payload.description || null,
        status: 'pending',
      })
      .select()
      .single();

    if (error) throw error;
    return data as Report;
  },

  getMyReports: async (): Promise<Report[]> => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data: identity } = await supabase
      .from('anonymous_identities')
      .select('id')
      .eq('user_id', user.id)
      .single();

    if (!identity) return [];

    const { data } = await supabase
      .from('reports')
      .select('*')
      .eq('reporter_id', identity.id)
      .order('created_at', { ascending: false });

    return data || [];
  },

  // Admin
  getAdminStats: async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const [totalUsers, onlineUsers, totalMessages, totalReports, pendingReports] =
      await Promise.all([
        supabase.from('profiles').select('id', { count: 'exact', head: true }),
        supabase.from('anonymous_identities').select('id', { count: 'exact', head: true }).eq('is_active', true),
        supabase.from('messages').select('id', { count: 'exact', head: true }).eq('deleted', false),
        supabase.from('reports').select('id', { count: 'exact', head: true }),
        supabase.from('reports').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
      ]);

    return {
      total_users: totalUsers.count || 0,
      online_users: onlineUsers.count || 0,
      total_messages: totalMessages.count || 0,
      total_reports: totalReports.count || 0,
      pending_reports: pendingReports.count || 0,
    };
  },

  listUsers: async (): Promise<AnonymousIdentity[]> => {
    const { data } = await supabase
      .from('anonymous_identities')
      .select('*, character:characters(name, display_name, avatar_url)')
      .order('last_active_at', { ascending: false });

    return data || [];
  },

  suspendUser: async (userId: string, reason?: string): Promise<void> => {
    const { error } = await supabase.functions.invoke('moderation', {
      body: { target_user_id: userId, reason, action: 'suspend' },
    });
    if (error) throw error;
  },

  deleteMessageAdmin: async (messageId: string, reason?: string): Promise<void> => {
    const { error } = await supabase.functions.invoke('moderation', {
      body: { message_id: messageId, reason, action: 'delete_message' },
    });
    if (error) throw error;
  },

  getModerationLogs: async () => {
    const { data } = await supabase
      .from('moderation_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);
    return data || [];
  },

  createAnnouncement: async (payload: {
    title: string;
    content: string;
    published?: boolean;
  }): Promise<Announcement> => {
    const { data, error } = await supabase.functions.invoke('announcements', {
      body: payload,
    });
    if (error) throw error;
    return data.announcement;
  },

  listAnnouncements: async (published = true): Promise<Announcement[]> => {
    const { data } = await supabase
      .from('announcements')
      .select('*')
      .eq('published', published)
      .order('created_at', { ascending: false });
    return data || [];
  },

  updateReportStatus: async (id: string, status: string): Promise<void> => {
    const { error } = await supabase.functions.invoke('moderation', {
      body: { report_id: id, status, action: 'report' },
    });
    if (error) throw error;
  },
};

function normalizeMessage(raw: any): Message {
  return {
    id: raw.id,
    room_id: raw.room_id,
    sender_id: raw.sender_id,
    sender: raw.sender
      ? {
          id: raw.sender.id,
          character: raw.sender.character,
          department: raw.department || '',
          academic_year: raw.academic_year || '',
        }
      : undefined,
    content: raw.content,
    reply_to_id: raw.reply_to_id,
    edited: raw.edited,
    edited_at: raw.edited_at,
    deleted: raw.deleted,
    deleted_at: raw.deleted_at,
    created_at: raw.created_at,
    reactions: raw.reactions || [],
    replies: raw.replies || [],
  };
}

export type { DirectMessage };
