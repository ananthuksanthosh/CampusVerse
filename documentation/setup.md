# CampusVerse — Setup Guide

## Prerequisites

- Node.js >= 20
- npm >= 10
- PostgreSQL >= 15 (or Docker)

## 1. Clone / extract the project

```bash
cd campusverse
```

## 2. Install dependencies

```bash
# Install all workspace dependencies (root + backend + frontend)
npm install
```

Then install backend dependencies:

```bash
cd backend
npm install
cd ..
```

And frontend dependencies:

```bash
cd frontend
npm install
cd ..
```

> Note: If you are in an environment where the npm registry is blocked, configure a mirror or use an offline cache before running `npm install`.

## 3. Configure environment

```bash
cp .env.example .env
cp backend/.env.example backend/.env
```

Edit `.env` and `backend/.env` with your values:

- `DATABASE_URL` — PostgreSQL connection string
- `SESSION_SECRET` — long random string (use `openssl rand -hex 32`)
- `FRONTEND_URL` — your frontend URL (default `http://localhost:5173`)
- `ENABLE_EMAIL_VERIFICATION` — set to `true` to enable college email verification

## 4. Set up the database

Option A — using Docker (recommended):

```bash
docker-compose up -d db
```

Option B — using a local PostgreSQL instance:

1. Create a database named `campusverse`
2. Update `DATABASE_URL` in `.env`
3. Run migrations:

```bash
cd backend
npx prisma migrate deploy
npx prisma db seed
cd ..
```

The seed script creates:
- 15 fictional character identities
- 12 departments
- 5 academic years
- 3 chat rooms (General, Confessions, Announcements)
- A default admin user (`admin@campusverse.internal`)

## 5. Run in development

From the repo root:

```bash
npm run dev
```

- Backend API: http://localhost:5000
- Frontend: http://localhost:5173

## 6. Run with Docker

```bash
docker-compose up --build
```

Then open http://localhost:5173.

## Verification checklist

- [ ] Registration page loads and accepts department + year
- [ ] A fictional character is assigned automatically
- [ ] Redirect to dashboard after registration
- [ ] Real-time chat messages send and persist
- [ ] Online counter updates when users connect/disconnect
- [ ] Admin routes are inaccessible to normal students
- [ ] Reports can be created and reviewed by admins