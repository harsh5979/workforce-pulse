import { Router } from 'express';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import { pool } from '../config/db';
import { createSession, getUserFromReq, revokeSession, sessionAge } from '../middleware/session';
const router = Router();
const cookieOptions = { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax' as const, path: '/' };
router.post('/login', rateLimit({ windowMs: 15 * 60 * 1000, max: 20 }), async (req, res) => {
  try {
    const { email, password } = req.body;
    if (typeof email !== 'string' || typeof password !== 'string' || password.length > 256) {
      res.status(400).json({ error: 'Email and password required' }); return;
    }
    const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    const user = result.rows[0];
    if (!user || !await bcrypt.compare(password, user.password_hash)) {
      res.status(401).json({ error: 'Invalid email or password' }); return;
    }
    const identity = { id: user.id, email: user.email, role: user.role };
    res.cookie('auth_token', createSession(identity), { ...cookieOptions, maxAge: sessionAge });
    res.json({ success: true, user: identity });
  } catch { res.status(500).json({ error: 'Login failed' }); }
});
router.post('/logout', (req, res) => {
  revokeSession(req);
  res.clearCookie('auth_token', cookieOptions);
  res.json({ success: true });
});
router.get('/me', (req, res) => {
  const user = getUserFromReq(req);
  if (!user) { res.status(401).json({ error: 'Unauthorized' }); return; }
  res.json({ success: true, user });
});
export default router;
