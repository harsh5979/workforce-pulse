import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { login, logout } from '../controllers/auth';
import { requireSession } from '../middleware/session';

const router = Router();
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: 'Too many sign-in attempts. Please try again later.' },
});

router.post('/login', loginLimiter, login);
router.post('/logout', logout);
router.get('/me', requireSession, (_req, res) => {
  res.json({ success: true, ...res.locals.session, serverTime: Date.now() });
});
export default router;
