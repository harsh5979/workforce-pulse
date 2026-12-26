export interface Credentials { email: string; password: string }
export interface Session {
  success: true;
  user: { id: number; email: string; role: string | null };
  expiresAt: string;
  serverTime: number;
}
