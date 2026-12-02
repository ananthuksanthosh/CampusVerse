import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { prisma } from '../config/db';

export interface AuthRequest extends Request {
  userId?: string;
  identityId?: string;
  characterName?: string;
  department?: string;
  academicYear?: string;
  isAdmin?: boolean;
}

export function authenticate(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): void {
  const token =
    req.headers.authorization?.replace('Bearer ', '') ||
    req.cookies?.token;

  if (!token) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  try {
    const decoded = jwt.verify(
      token,
      process.env.SESSION_SECRET || 'fallback-secret'
    ) as { userId: string; identityId?: string };

    req.userId = decoded.userId;
    if (decoded.identityId) {
      req.identityId = decoded.identityId;
    }
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}

export async function requireIdentity(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  if (!req.userId) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  const identity = await prisma.anonymousIdentity.findUnique({
    where: { userId: req.userId },
    include: { user: true, character: true },
  });

  if (!identity || !identity.isActive || identity.user.isSuspended) {
    res.status(403).json({ error: 'Identity not active or account suspended' });
    return;
  }

  req.identityId = identity.id;
  req.characterName = identity.character.name;
  req.department = identity.department;
  req.academicYear = identity.academicYear;
  req.isAdmin = identity.user.isAdmin;
  next();
}

export function adminOnly(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): void {
  if (!req.isAdmin) {
    res.status(403).json({ error: 'Admin access required' });
    return;
  }
  next();
}

export function optionalAuth(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): void {
  const token =
    req.headers.authorization?.replace('Bearer ', '') ||
    req.cookies?.token;

  if (!token) {
    next();
    return;
  }

  try {
    const decoded = jwt.verify(
      token,
      process.env.SESSION_SECRET || 'fallback-secret'
    ) as { userId: string };
    req.userId = decoded.userId;
  } catch {
    // ignore invalid token for optional auth
  }
  next();
}
