# CampusVerse — Supabase Setup (Free Tier)

This replaces the self-hosted Node/Socket.IO backend with Supabase free tier.

## 1. Create a Supabase Project

1. Go to https://supabase.com and create a free account.
2. Create a new project (free tier).
3. Note your project reference (e.g., `abcdefghijklmnop`).

## 2. Get API Keys

In the Supabase Dashboard: **Settings > API**

- `Project URL` → `VITE_SUPABASE_URL`
- `anon public` key → `VITE_SUPABASE_ANON_KEY`
- `service_role` key → `SUPABASE_SERVICE_ROLE_KEY` (backend/Edge Functions only)

> **Never** expose `SUPABASE_SERVICE_ROLE_KEY` in frontend code.

## 3. Apply the Database Schema

In the Supabase Dashboard: **SQL Editor**

Paste and run the contents of:
- `supabase/migrations/001_initial_schema.sql`
- `supabase/seed/seed.sql`

This creates all tables, RLS policies, Realtime publication, and seed data.

## 4. Enable Realtime

In the Supabase Dashboard: **Database > Replication**

Enable realtime for these tables:
- `messages`
- `direct_messages`
- `message_reactions`
- `anonymous_identities`
- `reports`
- `announcements`

Or run the SQL from the migration which adds them to the `supabase_realtime` publication.

## 5. Deploy Edge Functions

Install the Supabase CLI:

```bash
npm install -g supabase
supabase login
```

Link your project:

```bash
supabase link --project-ref your-project-ref
```

Deploy functions:

```bash
supabase functions deploy assign-character
supabase functions deploy moderation
supabase functions deploy announcements
```

Set secrets for each function:

```bash
supabase secrets set SUPABASE_URL=https://your-project-ref.supabase.co
supabase secrets set SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

## 6. Configure Environment Variables

Copy `.env.example` to `.env` and fill in:

```bash
cp .env.example .env
cp frontend/.env.example frontend/.env
```

Fill in `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY`.

## 7. Create Admin User

1. Sign up a user through the app (or Supabase Auth UI).
2. In the SQL Editor, mark them as admin:

```sql
update profiles set is_admin = true where id = '<auth-user-id>';
```

## Free Tier Limits

- 500 MB database
- 2 GB bandwidth
- 1 GB file storage
- Realtime: 200 concurrent connections, 1 million messages/month

Optimize by using pagination (50 messages per page) and avoiding unnecessary subscriptions.
