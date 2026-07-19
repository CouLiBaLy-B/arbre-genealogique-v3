// Client HTTP axios partagé. Injecte le JWT et normalise les erreurs.

import axios from 'axios';

export const TOKEN_STORAGE_KEY = 'genealogy-token';

export const getToken = (): string | null =>
  localStorage.getItem(TOKEN_STORAGE_KEY);

export const setToken = (token: string | null): void => {
  if (token) localStorage.setItem(TOKEN_STORAGE_KEY, token);
  else localStorage.removeItem(TOKEN_STORAGE_KEY);
};

const baseURL = `${import.meta.env.VITE_API_URL ?? ''}/api`;

export const http = axios.create({ baseURL });

http.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

http.interceptors.response.use(
  (response) => response,
  (error) => {
    // 401 : session expirée → on purge le token (l'app redirige vers /login).
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      setToken(null);
    }
    const message =
      (axios.isAxiosError(error) &&
        (error.response?.data as { error?: string } | undefined)?.error) ||
      (error instanceof Error ? error.message : 'Erreur réseau');
    return Promise.reject(new Error(message));
  },
);
