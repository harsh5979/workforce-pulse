import type { RequestHandler, CookieOptions } from 'express';
import { z } from 'zod';
import { env } from '../config/env';
import { signIn, signOut } from '../services/session';
import { sessionToken } from '../middleware/session';

// Host-only on purpose: other apps share the parent domain and must not receive this cookie.
const options: CookieOptions = {
  httpOnly: true, secure: env.NODE_ENV === 'production', sameSite: 'lax',
  path: '/',
};
const credentials = z.object({ email: z.string().email(), password: z.string().min(1).max(256) });

export const login: RequestHandler = async (req, res, next) => {
  try {
    const parsed = credentials.safeParse(req.body);
    const session = parsed.success && await signIn(parsed.data.email, parsed.data.password, sessionToken(req));
    if (!session) {
      res.status(401).json({ success: false, error: 'Invalid email or password.' });
      return;
    }
    const { token, user, expiresAt } = session;
    res.cookie('auth_token', token, { ...options, expires: expiresAt });
    res.json({ success: true, user, expiresAt });
  } catch (error) { next(error); }
};

export const logout: RequestHandler = async (req, res, next) => {
  try {
    await signOut(sessionToken(req));
    res.clearCookie('auth_token', options);
    res.json({ success: true });
  } catch (error) { next(error); }
};
