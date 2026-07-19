// État d'authentification (Zustand). Le token est persisté dans localStorage
// via le helper http ; l'utilisateur courant est rechargé au démarrage.

import { create } from 'zustand';
import type { AuthUser } from '@shared/types';
import { authApi, type LoginInput, type RegisterInput } from './api/auth';
import { getToken, setToken } from './lib/http';

interface AuthState {
  token: string | null;
  user: AuthUser | null;
  initialized: boolean;
  login: (input: LoginInput) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  logout: () => void;
  loadMe: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  token: getToken(),
  user: null,
  initialized: false,

  login: async (input) => {
    const { token, user } = await authApi.login(input);
    setToken(token);
    set({ token, user, initialized: true });
  },

  register: async (input) => {
    const { token, user } = await authApi.register(input);
    setToken(token);
    set({ token, user, initialized: true });
  },

  logout: () => {
    setToken(null);
    set({ token: null, user: null });
  },

  loadMe: async () => {
    if (!get().token) {
      set({ initialized: true });
      return;
    }
    try {
      const user = await authApi.me();
      set({ user, initialized: true });
    } catch {
      // Token invalide/expiré : on déconnecte proprement.
      setToken(null);
      set({ token: null, user: null, initialized: true });
    }
  },
}));
