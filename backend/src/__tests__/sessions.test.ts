import express from 'express';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { db, pool } from '../config/db';
import { browserSessions, users } from '../db/schema';
import auth from '../routes/auth.routes';
import { checkOrigin, requireSession } from '../middleware/session';
import { env } from '../config/env';
import { lifetime } from '../services/session';

describe('origin check', () => {
  const app = express();
  app.use(checkOrigin);
  app.all('/', (_req, res) => { res.sendStatus(204); });
  it('blocks cross-site writes and allows same-site, read and non-browser requests', async () => {
    await request(app).post('/').set('Origin', 'https://untrusted.example').expect(403);
    await request(app).post('/').set('Origin', 'null').expect(403);
    await request(app).post('/').set('Origin', new URL(env.SITE_URL).origin).expect(204);
    await request(app).get('/').set('Origin', 'https://untrusted.example').expect(204);
    await request(app).post('/').expect(204);
  });
});

// Run only against a disposable, migrated database.
const integration = process.env.TEST_DATABASE_URL && process.env.TEST_DATABASE_URL === process.env.DATABASE_URL
  ? describe : describe.skip;
integration('browser session lifecycle', () => {
  const app = express();
  app.use(express.json(), cookieParser());
  app.use('/api/auth', auth);
  app.get('/protected', requireSession, (_req, res) => res.sendStatus(204));
  const credentials = { email: randomUUID() + '@example.test', password: randomUUID() };
  let userId: number;
  beforeAll(async () => {
    const [user] = await db.insert(users).values({
      email: credentials.email, passwordHash: await bcrypt.hash(credentials.password, 4),
    }).returning();
    userId = user.id;
  });
  afterAll(async () => {
    await db.delete(users).where(eq(users.email, credentials.email));
    await pool.end();
  });
  it('enforces expiry, account replacement and logout for protected requests', async () => {
    const client = request.agent(app);
    await client.post('/api/auth/login').send({ ...credentials, password: 'wrong' }).expect(401);
    await client.post('/api/auth/login').send({ email: ['x'], password: {} }).expect(401);
    const forged = Buffer.from(JSON.stringify({ id: 1, role: 'admin' })).toString('base64');
    await request(app).get('/protected').set('Cookie', 'auth_token=' + forged).expect(401);
    await client.get('/protected').expect(401);
    const login = await client.post('/api/auth/login').send(credentials).expect(200);
    expect(login.headers['set-cookie'][0]).not.toMatch(/domain=/i);
    const cookie = login.headers['set-cookie'][0].split(';')[0];
    expect(Date.parse(login.body.expiresAt) - Date.now()).toBeCloseTo(lifetime, -4);
    await client.get('/protected').expect(204);
    await client.post('/api/auth/login').send(credentials).expect(200);
    await request(app).get('/protected').set('Cookie', cookie).expect(401);
    await db.update(browserSessions).set({ expiresAt: new Date(0) }).where(eq(browserSessions.userId, userId));
    await client.get('/protected').expect(401);
    await client.get('/api/auth/me').expect(401);
    const fresh = await client.post('/api/auth/login').send(credentials).expect(200);
    await client.post('/api/auth/logout').expect(200);
    await request(app).get('/protected').set('Cookie', fresh.headers['set-cookie'][0].split(';')[0]).expect(401);
  });
});
