import { randomBytes } from 'node:crypto';
import type { Request, RequestHandler } from 'express';
import { env } from '../config/env';
export interface SessionUser { id: number; email: string; role: string }
const sessions = new Map<string, { user: SessionUser; expires: number }>();
export const sessionAge = 30 * 60 * 1000;
export function createSession(user: SessionUser): string {
  const token = randomBytes(32).toString('hex');
  for (const [key, value] of sessions) if (value.expires <= Date.now()) sessions.delete(key);
  sessions.set(token, { user, expires: Date.now() + sessionAge });
  return token;
}
export function getUserFromReq(req: Request): SessionUser | null {
  const token = req.cookies?.auth_token;
  if (typeof token !== 'string') return null;
  const session = sessions.get(token);
  if (!session || session.expires <= Date.now()) { sessions.delete(token); return null; }
  return session.user;
}
export function revokeSession(req: Request): void { sessions.delete(req.cookies?.auth_token); }
export const requireSession: RequestHandler = (req, res, next) => {
  if (!getUserFromReq(req)) { res.status(401).json({ error: 'Unauthorized' }); return; }
  next();
};
export const checkOrigin: RequestHandler = (req, res, next) => {
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && req.headers.origin && req.headers.origin !== env.SITE_URL) {
    res.status(403).json({ error: 'Invalid origin' }); return;
  }
  next();
};
