import { cookies } from 'next/headers';
import { eq, and, gt, lt } from 'drizzle-orm';
import { db, ensureDbReady } from '@/db';
import { sessions, users, venues } from '@/db/schema';
import { generateSessionToken, hashSessionToken } from './auth-crypto';

export const SESSION_COOKIE = 'piko_session';
const SESSION_TTL_MS = 14 * 24 * 60 * 60 * 1000; // 14 days

export async function createSession(userId: string): Promise<string> {
  await ensureDbReady();
  const token = generateSessionToken();
  const id = hashSessionToken(token);
  const now = Date.now();
  // Prune expired sessions opportunistically
  await db.delete(sessions).where(lt(sessions.expiresAt, now)).catch(() => {});
  await db.insert(sessions).values({
    id,
    userId,
    expiresAt: now + SESSION_TTL_MS,
    createdAt: now,
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  });

  return token;
}

export async function destroySession(): Promise<void> {
  await ensureDbReady();
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (token) {
    const id = hashSessionToken(token);
    await db.delete(sessions).where(eq(sessions.id, id));
  }
  cookieStore.delete(SESSION_COOKIE);
}

export async function getSessionUser() {
  await ensureDbReady();
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const id = hashSessionToken(token);
  const now = Date.now();

  const rows = await db
    .select({
      userId: users.id,
      email: users.email,
      name: users.name,
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(and(eq(sessions.id, id), gt(sessions.expiresAt, now)))
    .limit(1);

  return rows[0] ?? null;
}

export async function getPrimaryVenueForUser(userId: string) {
  await ensureDbReady();
  const rows = await db
    .select()
    .from(venues)
    .where(eq(venues.ownerId, userId))
    .limit(1);
  return rows[0] ?? null;
}
