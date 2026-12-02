export type Department =
  | 'Computer Science'
  | 'Computer Applications'
  | 'Electronics'
  | 'Electrical'
  | 'Mechanical'
  | 'Civil'
  | 'Commerce'
  | 'Management'
  | 'Mathematics'
  | 'Physics'
  | 'Chemistry'
  | 'Other';

export type AcademicYear =
  | 'First Year'
  | 'Second Year'
  | 'Third Year'
  | 'Fourth Year'
  | 'Postgraduate';

export type RoomType = 'general' | 'department' | 'year' | 'department_year' | 'confessions' | 'announcements';

export interface Character {
  id: string;
  name: string;
  display_name: string;
  avatar_url: string;
  is_available: boolean;
}

export interface AnonymousIdentity {
  id: string;
  user_id: string;
  character_id: string;
  character?: Character;
  department: Department;
  academic_year: AcademicYear;
  is_active: boolean;
  last_active_at: string;
  connection_count: number;
  created_at: string;
  updated_at: string;
  is_admin?: boolean;
  is_suspended?: boolean;
}

export interface Profile {
  id: string;
  email?: string;
  is_admin: boolean;
  is_suspended: boolean;
  suspended_at?: string;
  suspended_reason?: string;
  created_at: string;
  updated_at: string;
}

export interface ChatRoom {
  id: string;
  name: string;
  slug: string;
  type: RoomType;
  department: string | null;
  academic_year: string | null;
  description: string | null;
  is_private: boolean;
  created_at: string;
  updated_at: string;
}

export interface Message {
  id: string;
  room_id: string;
  sender_id: string;
  sender?: {
    id: string;
    character?: Character;
    department: string;
    academic_year: string;
  };
  content: string;
  reply_to_id: string | null;
  edited: boolean;
  edited_at: string | null;
  deleted: boolean;
  deleted_at: string | null;
  created_at: string;
  reactions?: MessageReaction[];
  replies?: Message[];
}

export interface MessageReaction {
  id: string;
  message_id: string;
  user_id: string;
  emoji: string;
  created_at: string;
}

export interface DirectMessage {
  id: string;
  conversation_id: string;
  sender_id: string;
  sender?: {
    id: string;
    character?: Character;
  };
  content: string;
  edited: boolean;
  edited_at: string | null;
  deleted: boolean;
  deleted_at: string | null;
  created_at: string;
}

export interface Report {
  id: string;
  reporter_id: string;
  reported_user_id: string | null;
  message_id: string | null;
  reason: string;
  description: string | null;
  status: 'pending' | 'reviewed' | 'resolved' | 'dismissed';
  created_at: string;
  updated_at: string;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  author_id: string;
  published: boolean;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ModerationLog {
  id: string;
  action: string;
  target_type: string;
  target_id: string;
  moderator_id: string;
  reason: string | null;
  created_at: string;
}

export interface AuthConfig {
  departments: Department[];
  academic_years: AcademicYear[];
}
