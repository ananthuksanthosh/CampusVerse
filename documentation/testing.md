# CampusVerse — Testing Guide

## Manual testing checklist

### Registration & identity
- [ ] User can register with department + academic year only
- [ ] No real name or email is requested
- [ ] A fictional character is assigned automatically
- [ ] Character is unique among active users
- [ ] Character persists across sessions (logout/login)
- [ ] User is redirected to dashboard after registration

### Public chat rooms
- [ ] General room is open to all registered students
- [ ] Department room restricts to matching department
- [ ] Year room restricts to matching academic year
- [ ] Messages persist across page refreshes
- [ ] Typing indicators show in real time
- [ ] Message edit/delete works for the sender only
- [ ] Message reactions work
- [ ] Reply to messages works

### Active members
- [ ] Online counter updates in real time
- [ ] Department/year/online filters work
- [ ] Search by character name works
- [ ] Offline users show last active time

### Private messaging
- [ ] Direct messages send/receive in real time
- [ ] Conversation list shows unread counts
- [ ] Block user works
- [ ] Report user works

### Confessions
- [ ] Anonymous confessions post successfully
- [ ] Report functionality works on confessions
- [ ] Moderation review works for admins

### Admin
- [ ] Normal students cannot access /admin routes
- [ ] Admin can view stats, users, reports, logs
- [ ] Admin can suspend users
- [ ] Admin can delete messages
- [ ] Admin can publish announcements

## Automated testing (recommended)

Add the following test suites:

```bash
# Backend (e.g., Jest + Supertest)
cd backend
npm test

# Frontend (e.g., Vitest + React Testing Library)
cd frontend
npm test
```

### Suggested test cases

**Backend API:**
- POST `/api/auth/register` returns 201 with identity + token
- POST `/api/auth/register` with invalid department returns 400
- GET `/api/auth/me` without token returns 401
- POST `/api/rooms/:id/messages` creates and returns a message
- PATCH `/api/rooms/messages/:id` by non-owner returns 403
- POST `/api/reports` creates a report with status PENDING
- GET `/api/admin/stats` without admin role returns 403

**Socket.IO:**
- Connection with valid token joins presence rooms
- Disconnect marks user offline after all tabs close
- `message:new` broadcast reaches room members
- `typing:start`/`typing:stop` broadcast to room

**Frontend:**
- Registration form submits and redirects
- Chat messages render with character avatar + name
- Online status indicator reflects connection state
- Admin route redirects non-admin users