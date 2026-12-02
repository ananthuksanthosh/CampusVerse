# Docker Configuration

This directory contains Docker-related configuration for CampusVerse.

## docker-compose.yml (root)

Orchestrates three services:
- `db` — PostgreSQL 15
- `backend` — Node.js/Express/Socket.IO API server
- `frontend` — Nginx serving the React SPA (with API proxy)

## Usage

```bash
# Build and start all services
docker-compose up --build

# Start in detached mode
docker-compose up -d

# Stop and remove containers
docker-compose down

# View logs
docker-compose logs -f
```

## Environment variables

Copy `.env.example` to `.env` and set:
- `SESSION_SECRET` — long random string for session signing
- `ADMIN_SECRET_KEY` — admin access key
- `DATABASE_URL` — PostgreSQL connection string

## Volumes

- `campusverse_postgres_data` — persists database data across container restarts

## Notes

- The backend runs Prisma migrations on startup (`prisma migrate deploy`).
- The frontend Nginx config proxies `/api` and `/socket.io` to the backend.
- In production, bind the Postgres volume to a persistent location and use a real secret manager.