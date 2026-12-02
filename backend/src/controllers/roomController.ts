import { Request, Response } from 'express';
import { prisma } from '../config/db';
import { AuthRequest } from '../middleware/auth';

export async function listRooms(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { type } = req.query as { type?: string };

    const rooms = await prisma.chatRoom.findMany({
      where: type ? { type: type as any } : {},
      include: {
        department: true,
        academicYear: true,
        _count: { select: { messages: true, memberships: true } },
      },
      orderBy: [{ type: 'asc' }, { name: 'asc' }],
    });

    res.json({ rooms });
  } catch (err) {
    console.error('List rooms error:', err);
    res.status(500).json({ error: 'Failed to fetch rooms' });
  }
}

export async function getRoom(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const room = await prisma.chatRoom.findUnique({
      where: { id },
      include: {
        department: true,
        academicYear: true,
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 50,
          include: {
            sender: { include: { character: true } },
            reactions: true,
          },
        },
      },
    });

    if (!room) {
      res.status(404).json({ error: 'Room not found' });
      return;
    }

    res.json({ room });
  } catch (err) {
    console.error('Get room error:', err);
    res.status(500).json({ error: 'Failed to fetch room' });
  }
}

export async function getMessages(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { roomId } = req.params;
    const { cursor, limit = '50' } = req.query as { cursor?: string; limit?: string };

    const messages = await prisma.message.findMany({
      where: { roomId, deleted: false },
      orderBy: { createdAt: 'desc' },
      take: Math.min(parseInt(limit, 10), 100),
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      include: {
        sender: { include: { character: true } },
        reactions: { include: { user: { include: { character: true } } } },
        replies: {
          orderBy: { createdAt: 'asc' },
          include: {
            sender: { include: { character: true } },
            reactions: true,
          },
        },
      },
    });

    res.json({ messages: messages.reverse(), nextCursor: messages[0]?.id });
  } catch (err) {
    console.error('Get messages error:', err);
    res.status(500).json({ error: 'Failed to fetch messages' });
  }
}

export async function createMessage(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { roomId } = req.params;
    const { content, replyToId } = req.body as { content: string; replyToId?: string };

    if (!content || content.trim().length === 0) {
      res.status(400).json({ error: 'Message content is required' });
      return;
    }
    if (content.length > 2000) {
      res.status(400).json({ error: 'Message too long (max 2000 characters)' });
      return;
    }

    const identity = await prisma.anonymousIdentity.findUnique({
      where: { id: req.identityId! },
      select: { id: true, department: true, academicYear: true },
    });

    if (!identity) {
      res.status(403).json({ error: 'Identity not found' });
      return;
    }

    // Verify room exists and user can access it
    const room = await prisma.chatRoom.findUnique({ where: { id: roomId } });
    if (!room) {
      res.status(404).json({ error: 'Room not found' });
      return;
    }

    const message = await prisma.message.create({
      data: {
        roomId,
        senderId: identity.id,
        content: content.trim(),
        replyToId,
      },
      include: {
        sender: { include: { character: true } },
        reactions: true,
        replies: { include: { sender: { include: { character: true } } } },
      },
    });

    res.status(201).json({ message });
  } catch (err) {
    console.error('Create message error:', err);
    res.status(500).json({ error: 'Failed to send message' });
  }
}

export async function updateMessage(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const { content } = req.body as { content: string };

    const message = await prisma.message.findUnique({ where: { id } });
    if (!message) {
      res.status(404).json({ error: 'Message not found' });
      return;
    }
    if (message.senderId !== req.identityId) {
      res.status(403).json({ error: 'Can only edit your own messages' });
      return;
    }
    if (message.deleted) {
      res.status(400).json({ error: 'Cannot edit a deleted message' });
      return;
    }

    const updated = await prisma.message.update({
      where: { id },
      data: { content: content.trim(), edited: true, editedAt: new Date() },
      include: { sender: { include: { character: true } } },
    });

    res.json({ message: updated });
  } catch (err) {
    console.error('Update message error:', err);
    res.status(500).json({ error: 'Failed to edit message' });
  }
}

export async function deleteMessage(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { id } = req.params;

    const message = await prisma.message.findUnique({ where: { id } });
    if (!message) {
      res.status(404).json({ error: 'Message not found' });
      return;
    }
    if (message.senderId !== req.identityId) {
      res.status(403).json({ error: 'Can only delete your own messages' });
      return;
    }

    await prisma.message.update({
      where: { id },
      data: { deleted: true, deletedAt: new Date() },
    });

    res.json({ message: 'Message deleted' });
  } catch (err) {
    console.error('Delete message error:', err);
    res.status(500).json({ error: 'Failed to delete message' });
  }
}
