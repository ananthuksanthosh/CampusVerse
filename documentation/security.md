# CampusVerse — Security Documentation

## Threat model

CampusVerse is an anonymous campus chat platform. The primary security goals are:

1. **Anonymity** — real names, emails, phone numbers, and internal IDs are never exposed to other users.
2. **Pseudonymity** — users interact under fictional character identities, not real identities.
3. **Moderation** — anonymous does not mean unmoderated; reports, blocks, and admin review are enforced.
4. **Integrity** — messages, reports, and moderation logs are tamper-resistant via server-side authorization.

## What is NOT collected

- Real names
- Phone numbers
- Government IDs
- Physical addresses

## What IS collected (stored server-side only)

- College email (optional, for verification only — never exposed to other users)
- Department + academic year (public within campus context)
- Assigned fictional character identity
- Authentication tokens (hashed/secure session cookies)
- Messages and confessions (tied to anonymous identity, not real identity)
- IP addresses may be logged server-side for abuse investigations

## Pseudonymity notice

Anonymous identities are **pseudonymous, not guaranteed untraceable**. Authorized administrators may access limited account records (including linked email) for abuse investigations, subject to a documented privacy policy. Users should not assume complete anonymity from platform administrators.

## Security controls implemented

### Authentication & sessions
- JWT session tokens stored in `HttpOnly`, `SameSite=Lax`, secure (in production) cookies
- Tokens expire after `SESSION_MAX_AGE`
- Anonymous identity linked to internal user ID (never exposed client-side)

### Input validation
- `express-validator` on all API endpoints
- Zod schemas for request validation
- Message length limit: 2000 characters
- Department/year validated against allowed lists

### Rate limiting
- `express-rate-limit` applied globally (default 100 requests per 15 minutes)
- Configurable via `RATE_LIMIT_WINDOW_MS` and `RATE_LIMIT_MAX`

### XSS protection
- Helmet security headers
- All user content rendered as text (React escapes by default)
- No `dangerouslySetInnerHTML` used

### Authorization
- Middleware verifies authentication on protected routes
- `adminOnly` middleware restricts admin routes to `isAdmin` users
- Socket.IO authentication via JWT in handshake auth
- Private conversations accessible only to participants
- Message edit/delete restricted to sender (and admins for moderation)

### Database security
- Prisma ORM with parameterized queries (no SQL injection)
- Proper indexes and constraints
- Cascade deletes for related data

### Moderation & safety
- Report message / report user functionality
- Block user functionality
- Admin can delete messages, suspend users, review reports
- Moderation audit log (`ModerationLog` model) records all admin actions

### Environment protection
- Secrets never committed to version control (`.env` in `.gitignore`)
- `.env.example` provided with placeholder values
- `DATABASE_URL` and `SESSION_SECRET` must be set in production

## Recommended production hardening

1. Enable `NODE_ENV=production` (forces secure cookies)
2. Use a real `SESSION_SECRET` (not the default)
3. Terminate TLS at a reverse proxy
4. Restrict database access to the backend only
5. Set up database backups
6. Enable email verification to reduce abuse
7. Monitor `moderationLog` and `report` tables regularly
8. Consider adding CAPTCHA on registration if abuse is detected

## Disclosure

If you discover a security issue, please report it through the platform's reporting mechanism or contact the administrator directly. Do not disclose vulnerabilities publicly before they are addressed.