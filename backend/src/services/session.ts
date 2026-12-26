import { createHash, randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { activeSession, deleteSession, findUser, saveSession } from '../db/queries/sessions';

export const lifetime = 7 * 24 * 60 * 60 * 1000;
const digest = (token: string) => createHash('sha256').update(token).digest('hex');

export async function signIn(email: string, password: string, previous?: string) {
  const user = await findUser(email);
  if (!user || !await bcrypt.compare(password, user.passwordHash)) return null;
  const token = randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + lifetime);
  await saveSession(user.id, digest(token), expiresAt, previous ? digest(previous) : undefined);
  return { token, expiresAt, user: { id: user.id, email: user.email, role: user.role } };
}

export function readSession(token?: string) {
  if (token && /^[a-f0-9]{64}$/.test(token)) return activeSession(digest(token));
}

export async function signOut(token?: string) {
  if (token) await deleteSession(digest(token));
}
