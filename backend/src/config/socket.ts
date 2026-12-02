import { Server, type Socket } from 'socket.io';
import { createServer } from 'http';
import type { Express } from 'express';
import jwt from 'jsonwebtoken';
import prisma from './db';

interface AuthUser {
  userId: string;
  identityId: string;
  characterName: string;
  department: string;
  academicYear: string;
}

interface AuthSocket extends Socket {
  auth?: AuthUser;
}

export function initSocket(app: Express) {
  const httpServer = createServer(app);

  const io = new Server(httpServer, {
    cors: {
      origin: process.env.FRONTEND_URL || 'http://localhost:5173',
      credentials: true,
    },
    path: '/socket.io',
  });

  // Authentication middleware for Socket.IO
  io.use(async (socket: AuthSocket, next) => {
    try {
      const token =
        socket.handshake.auth.token ||
        socket.handshake.headers.authorization?.replace('Bearer ', '');

      if (!token) {
        return next(new Error('Authentication token required'));
      }

      const decoded = jwt.verify(
        token,
        process.env.SESSION_SECRET || 'fallback-secret'
      ) as { userId: string; identityId: string };

      const identity = await prisma.anonymousIdentity.findUnique({
        where: { id: decoded.identityId },
        include: { user: true, character: true },
      });

      if (!identity || !identity.isActive || identity.user.isSuspended) {
        return next(new Error('Invalid or inactive identity'));
      }

      socket.auth = {
        userId: identity.userId,
        identityId: identity.id,
        characterName: identity.character.name,
        department: identity.department,
        academicYear: identity.academicYear,
      };

      // Track concurrent connections
      await prisma.anonymousIdentity.update({
        where: { id: identity.id },
        data: { connectionCount: { increment: 1 }, lastActiveAt: new Date() },
      });

      next();
    } catch (err) {
      next(new Error('Authentication failed'));
    }
  });

  io.on('connection', (socket: AuthSocket) => {
    if (!socket.auth) return;
    const { identityId, characterName, department, academicYear } = socket.auth;

    // Join user's personal presence room
    socket.join(`user:${identityId}`);
    // Join department & year rooms for presence stats
    socket.join(`dept:${department}`);
    socket.join(`year:${academicYear}`);

    // Broadcast online status update
    io.to(`dept:${department}`).emit('presence:update', {
      identityId,
      characterName,
      department,
      academicYear,
      online: true,
    });

    socket.on('disconnect', async () => {
      try {
        const identity = await prisma.anonymousIdentity.findUnique({
          where: { id: identityId },
          select: { connectionCount: true },
        });

        if (identity && identity.connectionCount > 1) {
          await prisma.anonymousIdentity.update({
            where: { id: identityId },
            data: { connectionCount: { decrement: 1 } },
          });
        } else {
          await prisma.anonymousIdentity.update({
            where: { id: identityId },
            data: {
              connectionCount: 0,
              isActive: false,
              lastActiveAt: new Date(),
            },
          });
          io.to(`dept:${department}`).emit('presence:update', {
            identityId,
            characterName,
            department,
            academicYear,
            online: false,
          });
        }
      } catch (err) {
        console.error('Disconnect cleanup error:', err);
      }
    });

    // Join a chat room
    socket.on('room:join', (roomId: string) => {
      socket.join(`room:${roomId}`);
      socket.to(`room:${roomId}`).emit('room:user-joined', {
        identityId,
        characterName,
        roomId,
      });
    });

    socket.on('room:leave', (roomId: string) => {
      socket.leave(`room:${roomId}`);
    });

    // Typing indicator
    socket.on('typing:start', ({ roomId }: { roomId: string }) => {
      socket.to(`room:${roomId}`).emit('typing:start', {
        identityId,
        characterName,
        roomId,
      });
    });

    socket.on('typing:stop', ({ roomId }: { roomId: string }) => {
      socket.to(`room:${roomId}`).emit('typing:stop', {
        identityId,
        characterName,
        roomId,
      });
    });
  });

  return { httpServer, io };
}

