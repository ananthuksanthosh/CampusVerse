# CampusVerse — Deployment Guide

## Production build

```bash
# Build all workspaces
npm run build

# Start backend only (production)
cd backend
npm start
```

## Docker deployment

```bash
# Build and start all services
docker-compose up -d --build

# Verify services are healthy
docker-compose ps
```

## Environment variables for production

| Variable | Description | Required |
|---|---|---|
| `NODE_ENV` | Set to `production` | Yes |
| `PORT` | Backend port (default 5000) | No |
| `DATABASE_URL` | PostgreSQL connection string | Yes |
| `SESSION_SECRET` | Long random secret for JWT/signing | Yes |
| `FRONTEND_URL` | Frontend origin for CORS | Yes |
| `BASE_URL` | Public backend URL | No |
| `RATE_LIMIT_WINDOW_MS` | Rate limit window in ms | No |
| `RATE_LIMIT_MAX` | Max requests per window | No |
| `ENABLE_EMAIL_VERIFICATION` | Enable college email verification | No |
| `ADMIN_SECRET_KEY` | Admin access key | Yes |

Generate secrets:

```bash
openssl rand -hex 32   # SESSION_SECRET
openssl rand -hex 32   # ADMIN_SECRET_KEY
```

## Security headers

The backend uses Helmet with CORS configured to the frontend origin. Ensure:
- `SESSION_COOKIE_SECURE` is true (HTTPS in production)
- `SAMESITE=Lax` or `Strict` on session cookies
- Database is not exposed to the public internet

## Reverse proxy (Nginx example)

Terminate TLS at a reverse proxy (Nginx/Cloudflare/ALB) and forward to the backend on port 5000. Enable WebSocket passthrough for `/socket.io`.

## Database migrations

Run migrations before starting the backend:

```bash
npx prisma migrate deploy
```

Never run `prisma migrate reset` in production (it drops all data).

## Monitoring

- Health check: `GET /health` on the backend
- Watch `moderationLog` table for admin actions
- Watch `report` table for pending reviews