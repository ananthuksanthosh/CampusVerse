import { Request, Response } from 'express';
import { prisma } from '../config/db';
import { AuthRequest } from '../middleware/auth';

export async function createReport(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { reason, description, reportedUserId, messageId } = req.body as {
      reason: string;
      description?: string;
      reportedUserId?: string;
      messageId?: string;
    };

    if (!reason) {
      res.status(400).json({ error: 'Reason is required' });
      return;
    }

    const report = await prisma.report.create({
      data: {
        reporterId: req.identityId!,
        reportedUserId,
        messageId,
        reason,
        description,
        status: 'PENDING',
      },
      include: {
        reporter: { include: { character: true } },
        reportedUser: { include: { character: true } },
        message: true,
      },
    });

    res.status(201).json({ report });
  } catch (err) {
    console.error('Create report error:', err);
    res.status(500).json({ error: 'Failed to create report' });
  }
}

export async function listReports(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.isAdmin) {
      res.status(403).json({ error: 'Admin access required' });
      return;
    }

    const { status } = req.query as { status?: string };

    const reports = await prisma.report.findMany({
      where: status ? { status } : {},
      include: {
        reporter: { include: { character: true } },
        reportedUser: { include: { character: true } },
        message: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json({ reports });
  } catch (err) {
    console.error('List reports error:', err);
    res.status(500).json({ error: 'Failed to fetch reports' });
  }
}

export async function updateReportStatus(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.isAdmin) {
      res.status(403).json({ error: 'Admin access required' });
      return;
    }

    const { id } = req.params;
    const { status } = req.body as { status: string };

    const validStatuses = ['PENDING', 'REVIEWED', 'RESOLVED', 'DISMISSED'];
    if (!validStatuses.includes(status)) {
      res.status(400).json({ error: 'Invalid status' });
      return;
    }

    const report = await prisma.report.update({
      where: { id },
      data: { status },
      include: {
        reporter: { include: { character: true } },
        reportedUser: { include: { character: true } },
        message: true,
      },
    });

    res.json({ report });
  } catch (err) {
    console.error('Update report error:', err);
    res.status(500).json({ error: 'Failed to update report' });
  }
}

export async function getMyReports(req: AuthRequest, res: Response): Promise<void> {
  try {
    const reports = await prisma.report.findMany({
      where: { reporterId: req.identityId! },
      include: {
        reportedUser: { include: { character: true } },
        message: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json({ reports });
  } catch (err) {
    console.error('Get my reports error:', err);
    res.status(500).json({ error: 'Failed to fetch reports' });
  }
}
