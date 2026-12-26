import type { Request, RequestHandler } from 'express';
import { allowedOrigins } from '../config/origins';
import { readSession } from '../services/session';

export function sessionToken(req: Request) {
  const token = req.cookies?.auth_token ?? req.get('Authorization')?.match(/^Bearer (.+)$/)?.[1];
  return typeof token === 'string' ? token : undefined;
}

export const requireSession: RequestHandler = async (req, res, next) => {
  res.set('Cache-Control', 'private, no-store');
  try {
    const session = await readSession(sessionToken(req));
    if (!session) {
      res.status(401).json({ success: false, error: 'Please sign in again.' });
      return;
    }
    res.locals.session = session;
    next();
  } catch (error) { next(error); }
};

// Reject browser writes sent from other sites. Requests without an Origin are not browser cross-site writes.
export const checkOrigin: RequestHandler = (req, res, next) => {
  const origin = req.get('Origin');
  if (origin && !['GET', 'HEAD', 'OPTIONS'].includes(req.method) && !allowedOrigins.includes(origin)) {
    res.status(403).json({ success: false, error: 'Invalid origin' });
    return;
  }
  next();
};
