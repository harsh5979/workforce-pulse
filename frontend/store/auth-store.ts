import { create } from 'zustand';
import { api } from '@/lib/api-client';
import { sessionChanged } from '@/lib/session';
import type { Credentials } from '@/types';

interface AuthState {
  login: (credentials: Credentials) => Promise<void>;
  logout: () => Promise<void>;
}

export const useAuthStore = create<AuthState>(() => ({
  async login(credentials) {
    await api.login(credentials);
    sessionChanged();
  },
  async logout() {
    try {
      await api.logout();
      sessionChanged();
      window.location.replace('/login');
    } catch {
      window.alert('Sign out failed. Please try again.');
    }
  },
}));
