import axios from 'axios';
import { getStoredTokens, isTokenExpired, refreshTokens, saveTokens, clearTokens } from './keycloak';
import useAuthStore from '../store/authStore';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? '',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

/* ── Request interceptor ─────────────────────────────────────
   1. If token is expired → try refresh
   2. Attach Authorization: Bearer <token>
   3. Attach X-User-ID (keycloakId) for post/media/comment routes
───────────────────────────────────────────────────────────── */
api.interceptors.request.use(async (config) => {
  let { accessToken, refreshToken } = getStoredTokens();

  // Auto-refresh if expired
  if (accessToken && isTokenExpired() && refreshToken) {
    try {
      const newTokens = await refreshTokens(refreshToken);
      saveTokens(newTokens);
      accessToken = newTokens.access_token;
    } catch {
      clearTokens();
      useAuthStore.getState().logout();
      window.location.href = '/login';
      return Promise.reject(new Error('Session expired'));
    }
  }

  if (accessToken) {
    config.headers['Authorization'] = `Bearer ${accessToken}`;
  }

  // Send keycloakId as X-User-ID — all backend services use this to identify the caller
  const { keycloakId } = useAuthStore.getState();
  if (keycloakId) {
    config.headers['X-User-ID'] = keycloakId;
  }

  return config;
});

/* ── Response interceptor ────────────────────────────────────
   Handle 401: try once to refresh, then logout
───────────────────────────────────────────────────────────── */
api.interceptors.response.use(
  (res) => res,
  async (err) => {
    const original = err.config;
    if (err.response?.status === 401 && !original._retry) {
      original._retry = true;
      const { refreshToken } = getStoredTokens();
      if (refreshToken) {
        try {
          const newTokens = await refreshTokens(refreshToken);
          saveTokens(newTokens);
          original.headers['Authorization'] = `Bearer ${newTokens.access_token}`;
          return api(original);
        } catch {
          clearTokens();
          useAuthStore.getState().logout();
          window.location.href = '/login';
        }
      }
    }
    return Promise.reject(err);
  }
);

export default api;
