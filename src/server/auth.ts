import { hash as argon2Hash, verify as argon2Verify } from '@node-rs/argon2';
import crypto from 'crypto';
import type { NextFunction, Request, Response } from 'express';
import { and, eq, gt, isNull } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { adminAuditLogs, adminSessions, adminUsers, users } from '../db/schema.ts';
import { adminAuth } from '../lib/firebase-admin.ts';

const COOKIE_SECRET =
  process.env.COOKIE_SECRET || crypto.randomBytes(32).toString('hex');

export const ADMIN_COOKIE_NAME = 'ms_admin_sid';
export const VISITOR_COOKIE_NAME = 'ms_vid';

export interface AdminContext {
  adminUserId: number;
  username: string;
  fullName: string;
  email: string | null;
  role: string;
  mustChangePassword: boolean;
  sessionId: number;
  csrfToken: string;
}

export interface AdminRequest extends Request {
  admin?: AdminContext;
}

export interface CustomerRequest extends Request {
  customer?: {
    id: number;
    uid: string;
    email: string;
    displayName: string | null;
  };
}

// --- Password Hashing (Argon2id) ---
export async function hashPassword(password: string): Promise<string> {
  return argon2Hash(password, {
    algorithm: 2,
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1,
  });
}

export async function verifyPassword(
  hash: string,
  plain: string
): Promise<boolean> {
  try {
    return await argon2Verify(hash, plain);
  } catch {
    return false;
  }
}

// --- Token & Cookie Helpers ---
export function sha256(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function signValue(value: string): string {
  const sig = crypto
    .createHmac('sha256', COOKIE_SECRET)
    .update(value)
    .digest('base64url');
  return `${value}.${sig}`;
}

function verifySignedValue(signed: string): string | null {
  const idx = signed.lastIndexOf('.');
  if (idx <= 0) return null;
  const value = signed.slice(0, idx);
  const expected = signValue(value);
  const a = Buffer.from(signed);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return null;
  return crypto.timingSafeEqual(a, b) ? value : null;
}

export function isHttpsRequest(req: Request): boolean {
  return (
    req.secure ||
    req.headers['x-forwarded-proto'] === 'https'
  );
}

export function setSecureCookie(
  req: Request,
  res: Response,
  name: string,
  value: string,
  maxAgeMs: number
) {
  const secure = isHttpsRequest(req);
  res.cookie(name, value, {
    httpOnly: true,
    secure,
    sameSite: secure ? 'none' : 'lax',
    partitioned: secure ? true : undefined,
    maxAge: maxAgeMs,
    path: '/',
  });
}

export function clearSecureCookie(req: Request, res: Response, name: string) {
  const secure = isHttpsRequest(req);
  res.clearCookie(name, {
    httpOnly: true,
    secure,
    sameSite: secure ? 'none' : 'lax',
    partitioned: secure ? true : undefined,
    path: '/',
  });
}

// --- Persistent Visitor Token (Cart & Wishlist across refreshes) ---
export function getOrCreateVisitorToken(req: Request, res: Response): string {
  const existingRaw = req.cookies?.[VISITOR_COOKIE_NAME];
  if (typeof existingRaw === 'string') {
    const verified = verifySignedValue(existingRaw);
    if (verified && /^[a-f0-9-]{16,64}$/.test(verified)) {
      return verified;
    }
  }
  const token = crypto.randomUUID();
  setSecureCookie(
    req,
    res,
    VISITOR_COOKIE_NAME,
    signValue(token),
    1000 * 60 * 60 * 24 * 90 // 90 days
  );
  return token;
}

// --- Rate Limiting (Sliding Window) ---
const rateLimitStore = new Map<string, number[]>();

export function checkRateLimit(
  key: string,
  maxAttempts: number,
  windowMs: number
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const timestamps = (rateLimitStore.get(key) || []).filter(
    (t) => now - t < windowMs
  );
  if (timestamps.length >= maxAttempts) {
    const oldest = timestamps[0];
    const retryAfterSec = Math.ceil((windowMs - (now - oldest)) / 1000);
    rateLimitStore.set(key, timestamps);
    return { allowed: false, retryAfterSec };
  }
  timestamps.push(now);
  rateLimitStore.set(key, timestamps);
  return { allowed: true, retryAfterSec: 0 };
}

// --- Admin Sessions ---
export async function createAdminSession(
  adminUserId: number,
  req: Request,
  res: Response
): Promise<{ csrfToken: string; expiresAt: Date }> {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const csrfToken = crypto.randomBytes(24).toString('hex');
  const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 12); // 12 hours

  await db.insert(adminSessions).values({
    sessionTokenHash: sha256(rawToken),
    adminUserId,
    csrfToken,
    ipAddress: req.ip || null,
    userAgent: (req.headers['user-agent'] || '').slice(0, 250),
    expiresAt,
  });

  setSecureCookie(
    req,
    res,
    ADMIN_COOKIE_NAME,
    rawToken,
    1000 * 60 * 60 * 12
  );

  return { csrfToken, expiresAt };
}

export async function resolveAdminSession(
  req: Request
): Promise<AdminContext | null> {
  const rawToken = req.cookies?.[ADMIN_COOKIE_NAME];
  if (!rawToken || typeof rawToken !== 'string') return null;

  const tokenHash = sha256(rawToken);
  const now = new Date();

  const rows = await db
    .select({
      sessionId: adminSessions.id,
      csrfToken: adminSessions.csrfToken,
      expiresAt: adminSessions.expiresAt,
      adminUserId: adminUsers.id,
      username: adminUsers.username,
      fullName: adminUsers.fullName,
      email: adminUsers.email,
      role: adminUsers.role,
      mustChangePassword: adminUsers.mustChangePassword,
      isActive: adminUsers.isActive,
    })
    .from(adminSessions)
    .innerJoin(adminUsers, eq(adminSessions.adminUserId, adminUsers.id))
    .where(
      and(
        eq(adminSessions.sessionTokenHash, tokenHash),
        isNull(adminSessions.revokedAt),
        gt(adminSessions.expiresAt, now)
      )
    )
    .limit(1);

  if (!rows.length || !rows[0].isActive) return null;

  const row = rows[0];
  return {
    adminUserId: row.adminUserId,
    username: row.username,
    fullName: row.fullName,
    email: row.email,
    role: row.role,
    mustChangePassword: row.mustChangePassword,
    sessionId: row.sessionId,
    csrfToken: row.csrfToken,
  };
}

export const requireAdmin = async (
  req: AdminRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const admin = await resolveAdminSession(req);
    if (!admin) {
      return res.status(401).json({ error: 'অনুমোদন প্রয়োজন (Unauthorized)' });
    }

    // CSRF protection for state-changing admin operations
    const method = req.method.toUpperCase();
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
      const origin = req.headers.origin;
      const host = req.headers['x-forwarded-host'] || req.headers.host;
      if (origin && host) {
        try {
          const originHost = new URL(origin).host;
          if (originHost !== host) {
            return res.status(403).json({ error: 'Origin mismatch' });
          }
        } catch {
          return res.status(403).json({ error: 'Invalid origin' });
        }
      }

      const csrfHeader = req.headers['x-csrf-token'];
      if (
        typeof csrfHeader !== 'string' ||
        csrfHeader.length !== admin.csrfToken.length ||
        !crypto.timingSafeEqual(
          Buffer.from(csrfHeader),
          Buffer.from(admin.csrfToken)
        )
      ) {
        return res.status(403).json({ error: 'Invalid CSRF token' });
      }
    }

    req.admin = admin;
    next();
  } catch (err) {
    console.error('Admin auth error:', err);
    return res.status(500).json({ error: 'Authentication verification failed' });
  }
};

// --- Audit Logging ---
export async function logAdminAction(params: {
  adminUserId: number | null;
  action: string;
  entityType: string;
  entityId?: string | number | null;
  details?: Record<string, unknown>;
  ipAddress?: string;
}) {
  try {
    await db.insert(adminAuditLogs).values({
      adminUserId: params.adminUserId,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId != null ? String(params.entityId) : null,
      details: params.details || {},
      ipAddress: params.ipAddress || null,
    });
  } catch (err) {
    console.error('Failed to write audit log:', err);
  }
}

// --- Optional Firebase Customer Middleware ---
export const attachOptionalCustomer = async (
  req: CustomerRequest,
  _res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next();
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) return next();

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    const email = decoded.email || `${decoded.uid}@customer.local`;
    const displayName = decoded.name || null;

    const upserted = await db
      .insert(users)
      .values({
        uid: decoded.uid,
        email,
        displayName,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email,
          displayName: displayName || undefined,
          updatedAt: new Date(),
        },
      })
      .returning();

    if (upserted[0]) {
      req.customer = {
        id: upserted[0].id,
        uid: upserted[0].uid,
        email: upserted[0].email,
        displayName: upserted[0].displayName,
      };
    }
  } catch {
    // Invalid/expired customer token: treat as anonymous visitor
  }
  next();
};
