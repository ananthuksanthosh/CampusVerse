import type {
  ChatRoom,
  Message,
  Report,
  Announcement,
  AnonymousIdentity,
  AuthConfig,
} from '@/types';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

function getToken(): string | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(/(^|; )\s*token=([^;]+)/);
  return match ? decodeURIComponent(match[2]) : null;
}

async function request<T>(
  input: string,
  opts: RequestInit = {}
): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(opts.headers as Record<string, string>),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_URL}${input}`, {
    ...opts,
    headers,
    credentials: 'include',
  });

  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as ApiError;
    throw new Error(body.error || `Request failed (${res.status})`);
  }

  return res.json();
}

export const api = {
  // Auth
  getConfig: () => request<{ config: AuthConfig }>('/api/auth/config'),
  register: (department: string, academicYear: string) =>
    request<{ token: string; identity: AnonymousIdentity }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ department, academicYear }),
    }),
  login: () => request<{ token: string; identity: AnonymousIdentity }>('/api/auth/login', { method: 'POST' }),
  me: () => request<{ identity: AnonymousIdentity }>('/api/auth/me'),
  logout: () => request<{ message: string }>('/api/auth/logout', { method: 'POST' }),

  // Rooms
  listRooms: (type?: string) =>
    request<{ rooms: ChatRoom[] }>(
      `/api/rooms${type ? `?type=${type}` : ''}`
    ),
  getRoom: (id: string) => request<{ room: ChatRoom }>(`/api/rooms/${id}`),
  getMessages: (roomId: string, cursor?: string) =>
    request<{ messages: Message[]; nextCursor: string | undefined }>(
      `/api/rooms/${roomId}/messages${cursor ? `?cursor=${cursor}` : ''}`
    ),
  createMessage: (roomId: string, content: string, replyToId?: string) =>
    request<{ message: Message }>(`/api/rooms/${roomId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ content, replyToId }),
    }),
  updateMessage: (id: string, content: string) =>
    request<{ message: Message }>(`/api/rooms/messages/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ content }),
    }),
  deleteMessage: (id: string) =>
    request<{ message: string }>(`/api/rooms/messages/${id}`, { method: 'DELETE' }),

  // Reports
  createReport: (payload: {
    reason: string;
    description?: string;
    reportedUserId?: string;
    messageId?: string;
  }) => request<{ report: Report }>('/api/reports', { method: 'POST', body: JSON.stringify(payload) }),
  getMyReports: () => request<{ reports: Report[] }>('/api/reports/mine'),
  listReports: (status?: string) =>
    request<{ reports: Report[] }>(
      `/api/reports${status ? `?status=${status}` : ''}`
    ),
  updateReportStatus: (id: string, status: string) =>
    request<{ report: Report }>(`/api/reports/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  // Admin
  getAdminStats: () => request<{ stats: Record<string, any> }>('/api/admin/stats'),
  listUsers: () => request<{ users: AnonymousIdentity[] }>('/api/admin/users'),
  suspendUser: (userId: string, reason?: string) =>
    request<{ message: string }>(`/api/admin/users/${userId}/suspend`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),
  deleteMessageAdmin: (id: string, reason?: string) =>
    request<{ message: string }>(`/api/admin/messages/${id}`, {
      method: 'DELETE',
      body: JSON.stringify({ reason }),
    }),
  getModerationLogs: () => request<{ logs: any[] }>('/api/admin/moderation-logs'),
  createAnnouncement: (payload: { title: string; content: string; published?: boolean }) =>
    request<{ announcement: Announcement }>('/api/admin/announcements', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  listAnnouncements: (published?: boolean) =>
    request<{ announcements: Announcement[] }>(
      `/api/admin/announcements${published ? '?published=true' : ''}`
    ),
};

interface ApiError {
  error: string;
  details?: unknown;
}
