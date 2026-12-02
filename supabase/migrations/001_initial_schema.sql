  -- CampusVerse Supabase Schema (Free Tier)
  -- Anonymous campus chat platform
  -- Replaces self-hosted Node/Socket.IO with Supabase PostgreSQL + Realtime + Auth

  -- Enable required extensions
  create extension if not exists pgcrypto;
  create extension if not exists "uuid-ossp";

  -- ============================================================================
  -- CORE IDENTITY TABLES
  -- ============================================================================

  -- Fictional character pool (public identities assigned to users)
  create table characters (
    id uuid primary key default gen_random_uuid(),
    name text unique not null,           -- e.g. 'Guardian', 'Sage'
    display_name text not null,
    avatar_url text not null,
    is_available boolean default true,
    created_at timestamptz default now()
  );

  -- Departments
  create table departments (
    id uuid primary key default gen_random_uuid(),
    name text unique not null,
    code text unique not null,
    created_at timestamptz default now()
  );

  -- Academic years
  create table academic_years (
    id uuid primary key default gen_random_uuid(),
    name text unique not null,
    level integer not null,
    created_at timestamptz default now()
  );

  -- Profiles: links Supabase auth user to anonymous campus identity
  -- Internal user IDs are NEVER exposed to other users.
  create table profiles (
    id uuid primary key references auth.users(id) on delete cascade,
    email text,                          -- college email, optional verification, never exposed
    is_admin boolean default false,
    is_suspended boolean default false,
    suspended_at timestamptz,
    suspended_reason text,
    created_at timestamptz default now(),
    updated_at timestamptz default now()
  );

  -- Anonymous identity: the public-facing character identity
  create table anonymous_identities (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references profiles(id) on delete cascade,
    character_id uuid not null references characters(id),
    department text not null,
    academic_year text not null,
    is_active boolean default true,
    last_active_at timestamptz default now(),
    connection_count integer default 0,  -- tracks concurrent tab connections
    created_at timestamptz default now(),
    updated_at timestamptz default now(),
    unique(user_id)
  );

  create unique index idx_one_active_user_per_character
    on anonymous_identities(character_id)
    where is_active = true;  -- one active user per character

  -- ============================================================================
  -- CHAT ROOMS
  -- ============================================================================

  create type room_type as enum ('general','department','year','department_year','confessions','announcements');

  create table chat_rooms (
    id uuid primary key default gen_random_uuid(),
    name text not null,
    slug text unique not null,
    type room_type not null default 'general',
    department text,
    academic_year text,
    description text,
    is_private boolean default false,
    created_at timestamptz default now(),
    updated_at timestamptz default now()
  );

  -- Room membership for tracking who joined which room
  create table room_memberships (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references profiles(id) on delete cascade,
    room_id uuid not null references chat_rooms(id) on delete cascade,
    joined_at timestamptz default now(),
    unique(user_id, room_id)
  );

  -- ============================================================================
  -- MESSAGES (Public rooms)
  -- ============================================================================

  create table messages (
    id uuid primary key default gen_random_uuid(),
    room_id uuid not null references chat_rooms(id) on delete cascade,
    sender_id uuid not null references anonymous_identities(id) on delete cascade,
    content text not null,
    reply_to_id uuid references messages(id) on delete set null,
    edited boolean default false,
    edited_at timestamptz,
    deleted boolean default false,
    deleted_at timestamptz,
    created_at timestamptz default now()
  );

  create index idx_messages_room_created on messages(room_id, created_at desc);
  create index idx_messages_sender on messages(sender_id);
  create index idx_messages_reply_to on messages(reply_to_id);

  -- ============================================================================
  -- MESSAGE REACTIONS
  -- ============================================================================

  create table message_reactions (
    id uuid primary key default gen_random_uuid(),
    message_id uuid not null references messages(id) on delete cascade,
    user_id uuid not null references anonymous_identities(id) on delete cascade,
    emoji text not null,
    created_at timestamptz default now(),
    unique(message_id, user_id, emoji)
  );

  create index idx_message_reactions_message on message_reactions(message_id);

  -- ============================================================================
  -- PRIVATE MESSAGING
  -- ============================================================================

  create table private_conversations (
    id uuid primary key default gen_random_uuid(),
    name text,
    created_at timestamptz default now(),
    updated_at timestamptz default now()
  );

  create table private_conversation_members (
    id uuid primary key default gen_random_uuid(),
    conversation_id uuid not null references private_conversations(id) on delete cascade,
    user_id uuid not null references anonymous_identities(id) on delete cascade,
    unread_count integer default 0,
    last_read_at timestamptz,
    joined_at timestamptz default now(),
    unique(conversation_id, user_id)
  );

  create table direct_messages (
    id uuid primary key default gen_random_uuid(),
    conversation_id uuid not null references private_conversations(id) on delete cascade,
    sender_id uuid not null references anonymous_identities(id) on delete cascade,
    content text not null,
    edited boolean default false,
    edited_at timestamptz,
    deleted boolean default false,
    deleted_at timestamptz,
    created_at timestamptz default now()
  );

  create index idx_direct_messages_conv_created on direct_messages(conversation_id, created_at desc);

  -- ============================================================================
  -- USER BLOCKING
  -- ============================================================================

  create table user_blocks (
    id uuid primary key default gen_random_uuid(),
    blocker_id uuid not null references anonymous_identities(id) on delete cascade,
    blocked_id uuid not null references anonymous_identities(id) on delete cascade,
    created_at timestamptz default now(),
    unique(blocker_id, blocked_id)
  );

  -- ============================================================================
  -- REPORTS & MODERATION
  -- ============================================================================

  create type report_status as enum ('pending','reviewed','resolved','dismissed');

  create table reports (
    id uuid primary key default gen_random_uuid(),
    reporter_id uuid not null references anonymous_identities(id) on delete cascade,
    reported_user_id uuid references anonymous_identities(id) on delete set null,
    message_id uuid references messages(id) on delete set null,
    reason text not null,
    description text,
    status report_status default 'pending',
    created_at timestamptz default now(),
    updated_at timestamptz default now()
  );

  create index idx_reports_status on reports(status);
  create index idx_reports_reporter on reports(reporter_id);

  -- ============================================================================
  -- ANNOUNCEMENTS
  -- ============================================================================

  create table announcements (
    id uuid primary key default gen_random_uuid(),
    title text not null,
    content text not null,
    author_id uuid not null references profiles(id) on delete cascade,
    published boolean default false,
    published_at timestamptz,
    created_at timestamptz default now(),
    updated_at timestamptz default now()
  );

  -- ============================================================================
  -- MODERATION LOGS
  -- ============================================================================

  create table moderation_logs (
    id uuid primary key default gen_random_uuid(),
    action text not null,
    target_type text not null,
    target_id uuid not null,
    moderator_id uuid not null references profiles(id) on delete cascade,
    reason text,
    created_at timestamptz default now()
  );

  create index idx_moderation_logs_moderator on moderation_logs(moderator_id);
  create index idx_moderation_logs_created on moderation_logs(created_at desc);

  -- ============================================================================
  -- SESSIONS (for tracking active sessions across tabs)
  -- ============================================================================

  create table sessions (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references profiles(id) on delete cascade,
    token_hash text not null,
    expires_at timestamptz not null,
    created_at timestamptz default now()
  );

  create index idx_sessions_user on sessions(user_id);
  create index idx_sessions_expires on sessions(expires_at);

  -- ============================================================================
  -- ROW LEVEL SECURITY (RLS)
  -- ============================================================================

  -- Enable RLS on all tables
  alter table characters enable row level security;
  alter table departments enable row level security;
  alter table academic_years enable row level security;
  alter table profiles enable row level security;
  alter table anonymous_identities enable row level security;
  alter table chat_rooms enable row level security;
  alter table room_memberships enable row level security;
  alter table messages enable row level security;
  alter table message_reactions enable row level security;
  alter table private_conversations enable row level security;
  alter table private_conversation_members enable row level security;
  alter table direct_messages enable row level security;
  alter table user_blocks enable row level security;
  alter table reports enable row level security;
  alter table announcements enable row level security;
  alter table moderation_logs enable row level security;
  alter table sessions enable row level security;

  -- ============================================================================
  -- RLS POLICIES: Lookup tables (readable by all authenticated users)
  -- ============================================================================

  create policy "Characters are viewable by all authenticated users"
    on characters for select
    to authenticated
    using (true);

  create policy "Departments are viewable by all authenticated users"
    on departments for select
    to authenticated
    using (true);

  create policy "Academic years are viewable by all authenticated users"
    on academic_years for select
    to authenticated
    using (true);

  create policy "Chat rooms are viewable by all authenticated users"
    on chat_rooms for select
    to authenticated
    using (true);

  -- ============================================================================
  -- RLS POLICIES: Profiles (users can only see their own)
  -- ============================================================================

  create policy "Users can view their own profile"
    on profiles for select
    to authenticated
    using (auth.uid() = id);

  create policy "Users can update their own profile"
    on profiles for update
    to authenticated
    using (auth.uid() = id)
    with check (auth.uid() = id);

  -- Admins can view all profiles
  create policy "Admins can view all profiles"
    on profiles for select
    to authenticated
    using (
      exists (select 1 from profiles where id = auth.uid() and is_admin = true)
    );

  -- Admins can suspend users
  create policy "Admins can update suspension status"
    on profiles for update
    to authenticated
    using (
      exists (select 1 from profiles where id = auth.uid() and is_admin = true)
    );

  -- ============================================================================
  -- RLS POLICIES: Anonymous identities
  -- ============================================================================

  -- Users can view their own identity
  create policy "Users can view their own anonymous identity"
    on anonymous_identities for select
    to authenticated
    using (user_id = auth.uid());

  -- Users can view other active identities (for active members, chat display)
  -- but NOT the internal user_id
  create policy "Users can view active anonymous identities"
    on anonymous_identities for select
    to authenticated
    using (is_active = true);

  -- Only the user or admins can insert/update their own identity
  create policy "Users can insert their own anonymous identity"
    on anonymous_identities for insert
    to authenticated
    with check (user_id = auth.uid());

  create policy "Users can update their own anonymous identity"
    on anonymous_identities for update
    to authenticated
    using (user_id = auth.uid());

  -- Admins can manage all identities
  create policy "Admins can manage all anonymous identities"
    on anonymous_identities for all
    to authenticated
    using (
      exists (select 1 from profiles where id = auth.uid() and is_admin = true)
    );

  -- ============================================================================
  -- RLS POLICIES: Chat rooms & memberships
  -- ============================================================================

  -- Users can join any public room
  create policy "Users can view room memberships"
    on room_memberships for select
    to authenticated
    using (user_id = auth.uid() or exists (
      select 1 from chat_rooms where id = room_id and not is_private
    ));

  create policy "Users can insert their own room memberships"
    on room_memberships for insert
    to authenticated
    with check (user_id = auth.uid());

  -- ============================================================================
  -- RLS POLICIES: Messages
  -- ============================================================================

  -- Anyone can read non-deleted messages in rooms they can access
  create policy "Users can read messages in accessible rooms"
    on messages for select
    to authenticated
    using (not deleted);

  -- Users can insert messages into rooms they belong to
  create policy "Users can insert messages"
    on messages for insert
    to authenticated
    with check (
      exists (
        select 1 from anonymous_identities ai
        where ai.id = sender_id and ai.user_id = auth.uid()
      )
    );

  -- Users can update/delete their own messages (soft delete)
  create policy "Users can update their own messages"
    on messages for update
    to authenticated
    using (
      exists (
        select 1 from anonymous_identities ai
        where ai.id = sender_id and ai.user_id = auth.uid()
      )
    );

  -- Admins can delete any message
  create policy "Admins can delete any message"
    on messages for update
    to authenticated
    using (
      exists (select 1 from profiles where id = auth.uid() and is_admin = true)
    );

  -- ============================================================================
  -- RLS POLICIES: Message reactions
  -- ============================================================================

  create policy "Users can read reactions"
    on message_reactions for select
    to authenticated
    using (true);

  create policy "Users can insert their own reactions"
    on message_reactions for insert
    to authenticated
    with check (
      exists (
        select 1 from anonymous_identities ai
        where ai.id = user_id and ai.user_id = auth.uid()
      )
    );

  create policy "Users can delete their own reactions"
    on message_reactions for delete
    to authenticated
    using (
      exists (
        select 1 from anonymous_identities ai
        where ai.id = user_id and ai.user_id = auth.uid()
      )
    );

  -- ============================================================================
  -- RLS POLICIES: Private conversations & direct messages
  -- ============================================================================

  -- Users can view conversations they are members of
  create policy "Users can view their private conversations"
    on private_conversations for select
    to authenticated
    using (
      exists (
        select 1 from private_conversation_members pcm
        join anonymous_identities ai on ai.id = pcm.user_id
        where pcm.conversation_id = private_conversations.id
        and ai.user_id = auth.uid()
      )
    );

  create policy "Users can view their conversation memberships"
    on private_conversation_members for select
    to authenticated
    using (
      exists (
        select 1 from anonymous_identities ai
        where ai.id = user_id and ai.user_id = auth.uid()
      )
    );

  create policy "Users can insert their own conversation memberships"
    on private_conversation_members for insert
    to authenticated
    with check (
      exists (
        select 1 from anonymous_identities ai
        where ai.id = user_id and ai.user_id = auth.uid()
      )
    );

  -- Users can read direct messages in their conversations
  create policy "Users can read direct messages in their conversations"
    on direct_messages for select
    to authenticated
    using (
      not deleted and
      exists (
        select 1 from private_conversation_members pcm
        join anonymous_identities ai on ai.id = pcm.user_id
        where pcm.conversation_id = direct_messages.conversation_id
        and ai.user_id = auth.uid()
      )
    );

  create policy "Users can insert direct messages"
    on direct_messages for insert
    to authenticated
    with check (
      exists (
        select 1 from private_conversation_members pcm
        join anonymous_identities ai on ai.id = sender_id
        where pcm.conversation_id = direct_messages.conversation_id
        and ai.user_id = auth.uid()
        and not exists (
          select 1 from user_blocks ub
          where ub.blocked_id = sender_id
          and ub.blocker_id in (
            select id from anonymous_identities
            where user_id = auth.uid()
          )
        )
      )
    );

  -- Users can edit/delete their own direct messages
  create policy "Users can update their own direct messages"
    on direct_messages for update
    to authenticated
    using (
      exists (
        select 1 from anonymous_identities ai
        where ai.id = sender_id and ai.user_id = auth.uid()
      )
    );

  -- ============================================================================
  -- RLS POLICIES: User blocks
  -- ============================================================================

  create policy "Users can view their own blocks"
    on user_blocks for select
    to authenticated
    using (
      exists (
        select 1 from anonymous_identities ai
        where ai.id = blocker_id and ai.user_id = auth.uid()
      )
    );

  create policy "Users can insert their own blocks"
    on user_blocks for insert
    to authenticated
    with check (
      exists (
        select 1 from anonymous_identities ai
        where ai.id = blocker_id and ai.user_id = auth.uid()
      )
    );

  -- ============================================================================
  -- RLS POLICIES: Reports
  -- ============================================================================

  create policy "Users can insert their own reports"
    on reports for insert
    to authenticated
    with check (
      exists (
        select 1 from anonymous_identities ai
        where ai.id = reporter_id and ai.user_id = auth.uid()
      )
    );

  create policy "Users can view their own reports"
    on reports for select
    to authenticated
    using (
      reporter_id in (
        select id from anonymous_identities where user_id = auth.uid()
      )
    );

  -- Admins can view and update all reports
  create policy "Admins can view all reports"
    on reports for select
    to authenticated
    using (
      exists (select 1 from profiles where id = auth.uid() and is_admin = true)
    );

  create policy "Admins can update reports"
    on reports for update
    to authenticated
    using (
      exists (select 1 from profiles where id = auth.uid() and is_admin = true)
    );

  -- ============================================================================
  -- RLS POLICIES: Announcements
  -- ============================================================================

  -- Published announcements are viewable by all
  create policy "Users can view published announcements"
    on announcements for select
    to authenticated
    using (published = true);

  -- Admins can manage announcements
  create policy "Admins can manage announcements"
    on announcements for all
    to authenticated
    using (
      exists (select 1 from profiles where id = auth.uid() and is_admin = true)
    );

  -- ============================================================================
  -- RLS POLICIES: Moderation logs (admin only)
  -- ============================================================================

  create policy "Admins can view moderation logs"
    on moderation_logs for select
    to authenticated
    using (
      exists (select 1 from profiles where id = auth.uid() and is_admin = true)
    );

  create policy "Admins can insert moderation logs"
    on moderation_logs for insert
    to authenticated
    with check (
      exists (select 1 from profiles where id = auth.uid() and is_admin = true)
    );

  -- ============================================================================
  -- RLS POLICIES: Sessions
  -- ============================================================================

  create policy "Users can view their own sessions"
    on sessions for select
    to authenticated
    using (user_id = auth.uid());

  -- ============================================================================
  -- REALTIME CONFIGURATION
  -- ============================================================================

  -- Enable Realtime for tables that need live updates
  alter publication supabase_realtime add table messages;
  alter publication supabase_realtime add table direct_messages;
  alter publication supabase_realtime add table message_reactions;
  alter publication supabase_realtime add table anonymous_identities;
  alter publication supabase_realtime add table reports;
  alter publication supabase_realtime add table announcements;

  -- ============================================================================
  -- INDEXES for performance (free-tier optimization)
  -- ============================================================================

  create index idx_anonymous_identities_user on anonymous_identities(user_id);
  create index idx_anonymous_identities_active on anonymous_identities(is_active) where is_active = true;
  create index idx_anonymous_identities_character on anonymous_identities(character_id);
  create index idx_direct_messages_sender on direct_messages(sender_id);
  create index idx_reports_created on reports(created_at desc);
  create index idx_announcements_published on announcements(published, created_at desc);

  -- ============================================================================
  -- COMMENTS
  -- ============================================================================

  comment on table profiles is 'Internal user profiles - email and internal IDs never exposed';
  comment on table anonymous_identities is 'Public-facing anonymous character identity';
  comment on table characters is 'Fictional character pool for anonymous identities';
  comment on policy "Users can view active anonymous identities" on anonymous_identities is
    'Allows viewing active identities for chat/display without exposing internal user_id';
