import { env } from './env';

const local = ['http://localhost:3000', 'http://localhost:3001'];

export const allowedOrigins = [
  new URL(env.SITE_URL).origin,
  ...(env.NODE_ENV === 'production' ? [] : local),
];
