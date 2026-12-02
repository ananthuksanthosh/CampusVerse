import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { prisma } from '../config/db';
import { AuthRequest } from '../middleware/auth';

// Predefined fictional character pool (original/licensed-style avatars)
const CHARACTER_POOL = [
  { name: 'Guardian', displayName: 'The Guardian', avatarUrl: '/avatars/guardian.svg' },
  { name: 'Sage', displayName: 'The Sage', avatarUrl: '/avatars/sage.svg' },
  { name: 'Spark', displayName: 'Spark', avatarUrl: '/avatars/spark.svg' },
  { name: 'Nova', displayName: 'Nova', avatarUrl: '/avatars/nova.svg' },
  { name: 'Echo', displayName: 'Echo', avatarUrl: '/avatars/echo.svg' },
  { name: 'Orbit', displayName: 'Orbit', avatarUrl: '/avatars/orbit.svg' },
  { name: 'Pixel', displayName: 'Pixel', avatarUrl: '/avatars/pixel.svg' },
  { name: 'Zephyr', displayName: 'Zephyr', avatarUrl: '/avatars/zephyr.svg' },
  { name: 'Prism', displayName: 'Prism', avatarUrl: '/avatars/prism.svg' },
  { name: 'Flux', displayName: 'Flux', avatarUrl: '/avatars/flux.svg' },
  { name: 'Aura', displayName: 'Aura', avatarUrl: '/avatars/aura.svg' },
  { name: 'Koda', displayName: 'Koda', avatarUrl: '/avatars/koda.svg' },
  { name: 'Luma', displayName: 'Luma', avatarUrl: '/avatars/luma.svg' },
  { name: 'Vex', displayName: 'Vex', avatarUrl: '/avatars/vex.svg' },
  { name: 'Juno', displayName: 'Juno', avatarUrl: '/avatars/juno.svg' },
];

const DEPARTMENTS = [
  'Computer Science', 'Computer Applications', 'Electronics', 'Electrical',
  'Mechanical', 'Civil', 'Commerce', 'Management', 'Mathematics',
  'Physics', 'Chemistry', 'Other',
];

const ACADEMIC_YEARS = [
  'First Year', 'Second Year', 'Third Year', 'Fourth Year', 'Postgraduate',
];

function generateToken(userId: string, identityId?: string): string {
  const payload: { userId: string; identityId?: string } = { userId };
  if (identityId) payload.identityId = identityId;
  return jwt.sign(
    payload,
    process.env.SESSION_SECRET || 'fallback-secret',
    { expiresIn: process.env.SESSION_MAX_AGE ? `${parseInt(process.env.SESSION_MAX_AGE, 10)}s` : '7d' }
  );
}

export async function register(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { department, academicYear } = req.body as {
      department: string;
      academicYear: string;
    };

    if (!department || !academicYear) {
      res.status(400).json({ error: 'Department and academic year are required' });
      return;
    }

    if (!DEPARTMENTS.includes(department)) {
      res.status(400).json({ error: 'Invalid department' });
      return;
    }
    if (!ACADEMIC_YEARS.includes(academicYear)) {
      res.status(400).json({ error: 'Invalid academic year' });
      return;
    }

    // Create user (anonymous, no real name collected)
    const user = await prisma.user.create({
      data: {
        email: `anonymous-${uuidv4()}@campusverse.internal`, // placeholder, never exposed
        isAdmin: false,
      },
    });

    // Assign an available character not currently in use by active users
    const inUseCharacterIds = await prisma.anonymousIdentity.findMany({
      where: { isActive: true },
      select: { characterId: true },
    });
    const usedIds = new Set(
      inUseCharacterIds.map((c: { characterId: string }) => c.characterId)
    );

    let character = await prisma.character.findFirst({
      where: { isAvailable: true, id: { notIn: Array.from(usedIds) } },
    });

    if (!character) {
      // Reassign: pick any available character (safe reassignment logic)
      character = await prisma.character.findFirst({
        where: { isAvailable: true },
      });
    }

    if (!character) {
      res.status(503).json({ error: 'No character identities available at this time' });
      return;
    }

    // Mark character unavailable while in use
    await prisma.character.update({
      where: { id: character.id },
      data: { isAvailable: false },
    });

    const anonymousIdentity = await prisma.anonymousIdentity.create({
      data: {
        userId: user.id,
        characterId: character.id,
        department,
        academicYear,
        isActive: true,
        connectionCount: 1,
      },
      include: { character: true, user: true },
    });

    const token = generateToken(user.id, anonymousIdentity.id);

    // Set secure session cookie
    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: process.env.SESSION_MAX_AGE ? parseInt(process.env.SESSION_MAX_AGE, 10) : 7 * 24 * 60 * 60 * 1000,
    });

    res.status(201).json({
      message: 'Registration successful',
      token,
      identity: {
        identityId: anonymousIdentity.id,
        characterName: anonymousIdentity.character.name,
        displayName: anonymousIdentity.character.displayName,
        avatarUrl: anonymousIdentity.character.avatarUrl,
        department: anonymousIdentity.department,
        academicYear: anonymousIdentity.academicYear,
      },
    });
  } catch (err) {
    console.error('Registration error:', err);
    res.status(500).json({ error: 'Registration failed' });
  }
}

export async function login(req: AuthRequest, res: Response): Promise<void> {
  try {
    // Re-hydrate existing session from cookie token
    const token =
      req.headers.authorization?.replace('Bearer ', '') ||
      req.cookies?.token;

    if (!token) {
      res.status(401).json({ error: 'No session token' });
      return;
    }

    const decoded = jwt.verify(
      token,
      process.env.SESSION_SECRET || 'fallback-secret'
    ) as { userId: string };

    const identity = await prisma.anonymousIdentity.findUnique({
      where: { userId: decoded.userId },
      include: { user: true, character: true },
    });

    if (!identity || !identity.isActive || identity.user.isSuspended) {
      res.status(403).json({ error: 'Identity not active or account suspended' });
      return;
    }

    await prisma.anonymousIdentity.update({
      where: { id: identity.id },
      data: { connectionCount: { increment: 1 }, lastActiveAt: new Date() },
    });

    const newToken = generateToken(decoded.userId, identity.id);
    res.cookie('token', newToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: process.env.SESSION_MAX_AGE ? parseInt(process.env.SESSION_MAX_AGE, 10) : 7 * 24 * 60 * 60 * 1000,
    });

    res.json({
      message: 'Session restored',
      token: newToken,
      identity: {
        identityId: identity.id,
        characterName: identity.character.name,
        displayName: identity.character.displayName,
        avatarUrl: identity.character.avatarUrl,
        department: identity.department,
        academicYear: identity.academicYear,
      },
    });
  } catch (err) {
    res.status(401).json({ error: 'Invalid session' });
  }
}

export async function me(req: AuthRequest, res: Response): Promise<void> {
  try {
    const identity = await prisma.anonymousIdentity.findUnique({
      where: { userId: req.userId! },
      include: { user: true, character: true },
    });

    if (!identity) {
      res.status(404).json({ error: 'Identity not found' });
      return;
    }

    res.json({
      identity: {
        identityId: identity.id,
        userId: identity.userId,
        characterName: identity.character.name,
        displayName: identity.character.displayName,
        avatarUrl: identity.character.avatarUrl,
        department: identity.department,
        academicYear: identity.academicYear,
        isActive: identity.isActive,
        lastActiveAt: identity.lastActiveAt,
        isAdmin: identity.user.isAdmin,
        isSuspended: identity.user.isSuspended,
      },
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch identity' });
  }
}

export async function logout(req: AuthRequest, res: Response): Promise<void> {
  try {
    res.clearCookie('token');

    if (req.identityId) {
      await prisma.anonymousIdentity.update({
        where: { id: req.identityId },
        data: {
          connectionCount: { decrement: 1 },
          lastActiveAt: new Date(),
        },
      });
    }

    res.json({ message: 'Logged out' });
  } catch (err) {
    res.status(500).json({ error: 'Logout failed' });
  }
}

export function getConfig(_req: Request, res: Response): void {
  res.json({
    departments: DEPARTMENTS,
    academicYears: ACADEMIC_YEARS,
  });
}
