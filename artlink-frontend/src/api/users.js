import api from './axios';

/* ── Users ──────────────────────────────────────────────── */
export const getUser = (id) =>
  api.get(`/api/users/${id}`).then((r) => r.data);

export const getUserByUsername = (username) =>
  api.get(`/api/users/username/${username}`).then((r) => r.data);

// Look up a user by their Keycloak UUID (used to resolve post author IDs)
export const getUserByKeycloakId = (keycloakId) =>
  api.get(`/api/users/keycloak/${keycloakId}`).then((r) => r.data);

export const getAllUsers = () =>
  api.get('/api/users').then((r) => r.data);

export const getUsersBatch = (ids) =>
  api.post('/api/users/batch', { ids }).then((r) => r.data);

export const updateUser = (id, data) =>
  api.put(`/api/users/${id}`, data).then((r) => r.data);

// Returns [{ id, name }, ...] from the backend's CategoryResponse
export const getCategories = () =>
  api.get('/api/categories').then((r) => r.data.category ?? []);


// createUser is called during signup — no auth token exists yet.
// Use plain fetch so the Authorization interceptor doesn't interfere.
export const createUser = (data) =>
  fetch('/api/users', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  }).then(async (res) => {
    const text = await res.text();
    if (!res.ok) throw new Error(text || `Failed to create user (${res.status})`);
    return text; // backend returns plain "User added!" string
  });


/* ── Follow — backend now accepts Keycloak UUID from the standard X-User-ID header ── */
export const followUser = (targetId) =>
  api.post(`/api/users/${targetId}/follow`, {}).then((r) => r.data);

export const unfollowUser = (targetId) =>
  api.delete(`/api/users/${targetId}/follow`).then((r) => r.data);

export const getFollowStatus = (targetId) =>
  api.get(`/api/users/${targetId}/follow/status`).then((r) => r.data);

export const getFollowers = (userId) =>
  api.get(`/api/users/${userId}/followers`).then((r) => r.data);

export const getFollowing = (userId) =>
  api.get(`/api/users/${userId}/following`).then((r) => r.data);
