// Appels d'API d'authentification.

import type { AuthResponse, AuthUser } from '@shared/types';
import { http } from '../lib/http';

export interface RegisterInput {
  email: string;
  password: string;
  displayName: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export const authApi = {
  register: async (input: RegisterInput): Promise<AuthResponse> => {
    const { data } = await http.post<AuthResponse>('/auth/register', input);
    return data;
  },
  login: async (input: LoginInput): Promise<AuthResponse> => {
    const { data } = await http.post<AuthResponse>('/auth/login', input);
    return data;
  },
  me: async (): Promise<AuthUser> => {
    const { data } = await http.get<AuthUser>('/auth/me');
    return data;
  },
};
