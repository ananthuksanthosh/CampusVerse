import { Request, Response } from 'express';
import { prisma } from '../config/db';
import { AuthRequest } from '../middleware/auth';

export async function getStats(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.isAdmin) {
      res.status(403).json({ error: 'Admin access required' });
      return;
    }

    const [
      totalUsers,
      onlineUsers,
      suspendedUsers,
      totalMessages,
      totalReports,
      pendingReports,
      departments,
      years,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.anonymousIdentity.count({ where: { isActive: true } }),
      prisma.user.count({ where: { isSuspended: true } }),
      prisma.message.count({ where: { deleted: false } }),
      prisma.report.count(),
      prisma.report.count({ where: { status: 'PENDING' } }),
      prisma.department.findMany(),
      prisma.academicYear.findMany(),
    ]);

    const onlineByDept = await prisma.anonymousIdentity.groupBy({
      by: ['department'],
      where: { isActive: true },
      _count: { department: true },
    });

    const onlineByYear = await prisma.anonymousIdentity.groupBy({
      by: ['academicYear'],
      where: { isActive: true },
      _count: { academicYear: true },
    });

    res.json({
      stats: {
        totalUsers,
        onlineUsers,
        suspendedUsers,
        totalMessages,
        totalReports,
        pendingReports,
      },
      onlineByDept: onlineByDept as unknown as Array<{ department: string; _count: { department: number } }>,
      onlineByYear: onlineByYear as unknown as Array<{ academicYear: string; _count: { academicYear: number } }>,
      departments,
      years,
    });
  } catch (err) {
    console.error('Admin stats error:', err);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
}

export async function listUsers(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.isAdmin) {
      res.status(403).json({ error: 'Admin access required' });
      return;
    }

    const users = await prisma.anonymousIdentity.findMany({
      include: { user: true, character: true },
      orderBy: { lastActiveAt: 'desc' },
    });

    res.json({
      users: users.map((u: any) => ({
        identityId: u.id,
        userId: u.userId,
        characterName: u.character.name,
        displayName: u.character.displayName,
        avatarUrl: u.character.avatarUrl,
        department: u.department,
        academicYear: u.academicYear,
        isActive: u.isActive,
        lastActiveAt: u.lastActiveAt,
        isAdmin: u.user.isAdmin,
        isSuspended: u.user.isSuspended,
      })),
    });
  } catch (err) {
    console.error('List users error:', err);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
}

export async function suspendUser(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.isAdmin) {
      res.status(403).json({ error: 'Admin access required' });
      return;
    }

    const { userId } = req.params;
    const { reason } = req.body as { reason?: string };

    const user = await prisma.user.update({
      where: { id: userId },
      data: {
        isSuspended: true,
        suspendedAt: new Date(),
        suspendedReason: reason,
      },
    });

    await prisma.anonymousIdentity.updateMany({
      where: { userId },
      data: { isActive: false },
    });

    await prisma.moderationLog.create({
      data: {
        action: 'USER_SUSPENDED',
        targetType: 'USER',
        targetId: userId,
        moderatorId: req.userId!,
        reason,
      },
    });

    res.json({ message: 'User suspended', user });
  } catch (err) {
    console.error('Suspend user error:', err);
    res.status(500).json({ error: 'Failed to suspend user' });
  }
}

export async function deleteMessageAdmin(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.isAdmin) {
      res.status(403).json({ error: 'Admin access required' });
      return;
    }

    const { id } = req.params;
    const { reason } = req.body as { reason?: string };

    const message = await prisma.message.update({
      where: { id },
      data: { deleted: true, deletedAt: new Date() },
    });

    await prisma.moderationLog.create({
      data: {
        action: 'MESSAGE_DELETED',
        targetType: 'MESSAGE',
        targetId: id,
        moderatorId: req.userId!,
        reason,
      },
    });

    res.json({ message: 'Message deleted' });
  } catch (err) {
    console.error('Admin delete message error:', err);
    res.status(500).json({ error: 'Failed to delete message' });
  }
}

export async function getModerationLogs(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.isAdmin) {
      res.status(403).json({ error: 'Admin access required' });
      return;
    }

    const logs = await prisma.moderationLog.findMany({
      include: { moderator: true },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    res.json({ logs });
  } catch (err) {
    console.error('Get moderation logs error:', err);
    res.status(500).json({ error: 'Failed to fetch moderation logs' });
  }
}

export async function createAnnouncement(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.isAdmin) {
      res.status(403).json({ error: 'Admin access required' });
      return;
    }

    const { title, content, published } = req.body as {
      title: string;
      content: string;
      published?: boolean;
    };

    const announcement = await prisma.announcement.create({
      data: {
        title,
        content,
        authorId: req.userId!,
        published: published ?? false,
        publishedAt: published ? new Date() : undefined,
      },
    });

    res.status(201).json({ announcement });
  } catch (err) {
    console.error('Create announcement error:', err);
    res.status(500).json({ error: 'Failed to create announcement' });
  }
}

export async function listAnnouncements(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { published } = req.query as { published?: string };

    const announcements = await prisma.announcement.findMany({
      where: published === 'true' ? { published: true } : {},
      include: { author: { select: { id: true } } },
      orderBy: { createdAt: 'desc' },
    });

    res.json({ announcements });
  } catch (err) {
    console.error('List announcements error:', err);
    res.status(500).json({ error: 'Failed to fetch announcements' });
  }
}
