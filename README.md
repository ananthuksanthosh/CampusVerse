# CampusVerse

Anonymous Campus Chat Platform — a secure, real-time anonymous chatting web application for college students.

## Overview

CampusVerse lets students communicate without revealing real names or personal identities. During registration, users provide only their department and academic year. The system automatically assigns a unique fictional character username (e.g., Guardian, Sage, Nova) as the public identity across the platform.

## Architecture (Free Tier Only)

**Frontend (Vercel):**
- React + Vite + TypeScript
- Tailwind CSS, Framer Motion, Lucide React
- Supabase JavaScript client

**Backend & Database (Supabase Free Tier):**
- PostgreSQL database with Row Level Security (RLS)
- Supabase Realtime for live chat, presence, and typing indicators
- Supabase Auth for anonymous session management
- Supabase Edge Functions for privileged admin operations
- No self-hosted Node.js server, no Redis, no paid VPS

## Project Structure

```
campusverse/
├── frontend/              # React + Vite + TypeScript SPA (deploy to Vercel)
├── supabase/
│   ├── migrations/        # SQL schema + RLS policies + Realtime config
│   ├── functions/         # Edge Functions (assign-character, moderation, announcements)
│   ├── seed/              # Seed data
│   └── config.toml        # Local development config
├── backend/               # Legacy Node/Express (superseded by Supabase)
├── prisma/                # Legacy Prisma schema (superseded)
├── documentation/
│   ├── setup.md
│   ├── supabase-setup.md
│   ├── vercel-deploy.md
│   ├── testing.md
│   └── security.md
├── docker/                # Legacy Docker configs
├── docker-compose.yml     # Legacy
├── .env.example
├── frontend/.env.example
├── frontend/vercel.json
└── README.md
```

## Quick Start

### 1. Install dependencies
```bash
cd frontend
npm install
```

### 2. Configure environment
```bash
cp .env.example .env
cp frontend/.env.example frontend/.env
```

Fill in your Supabase URL and anon key from the Supabase Dashboard.

### 3. Set up Supabase
Follow `documentation/supabase-setup.md` to:
- Create a Supabase project (free tier)
- Apply the database schema and seed data
- Enable Realtime tables
- Deploy Edge Functions
- Create an admin user

### 4. Run locally
```bash
cd frontend
npm run dev
```

Frontend: http://localhost:5173

### 5. Deploy to Vercel
Follow `documentation/vercel-deploy.md`.

## Features

- Anonymous registration (department + academic year only)
- Automatic fictional character assignment with uniqueness guarantee
- Public chat rooms: General, Department, Year-wise, Department+Year, Confessions, Announcements
- Real-time messaging via Supabase Realtime
- Live active members and online statistics
- Private direct messaging with block/report
- Admin dashboard with moderation tools and audit logs
- Dark theme by default with light/dark toggle
- Responsive mobile layout
- Free-tier deployment: Vercel + Supabase

## Security

- Real names, emails, and internal IDs are never exposed to other users.
- Row Level Security restricts access to private conversations and rooms.
- Supabase service-role keys are never exposed in frontend code.
- Pseudonymous identities — not guaranteed untraceable; authorized administrators may access account records for abuse investigations per the privacy policy.

See `documentation/security.md` for full details.

## License

MIT