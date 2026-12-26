import { and, eq, gt, lte, or } from 'drizzle-orm';
import { db } from '../../config/db';
import { browserSessions as sessions, users } from '../schema';

export async function findUser(email: string) {
  const [user] = await db.select().from(users).where(eq(users.email, email));
  return user;
}

export async function saveSession(userId: number, digest: string, expiresAt: Date, previous?: string) {
  await db.transaction(async tx => {
    await tx.delete(sessions).where(or(lte(sessions.expiresAt, new Date()),
      previous ? eq(sessions.digest, previous) : undefined));
    await tx.insert(sessions).values({ userId, digest, expiresAt });
  });
}

export async function activeSession(digest: string) {
  const [session] = await db.select({
    user: { id: users.id, email: users.email, role: users.role },
    expiresAt: sessions.expiresAt,
  }).from(sessions).innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.digest, digest), gt(sessions.expiresAt, new Date())));
  return session;
}

export async function deleteSession(digest: string) {
  await db.delete(sessions).where(eq(sessions.digest, digest));
}
