import api from './axios';

/* ── Search Service ─────────────────────────────────────────── */

/**
 * Autocomplete suggestions — matches username.autocomplete / fullName.autocomplete
 * Returns up to ~5 quick results while the user types.
 */
export const searchSuggestions = (q) =>
  api.get('/api/search/suggestions', { params: { q } }).then((r) => r.data);

/**
 * Full user search — matches username, fullName, bio, skills, artCategory
 * Used on the /search results page.
 */
export const searchUsers = (q) =>
  api.get('/api/search/users', { params: { q } }).then((r) => r.data);

/**
 * Tag autocomplete — returns matching tag strings for live suggestions.
 * GET /api/search/tags/suggestions?q=digi → ["digital", "digital art", ...]
 */
export const suggestTags = (q) =>
  api.get('/api/search/tags/suggestions', { params: { q } }).then((r) => r.data);

/**
 * Full post search by tag via Elasticsearch.
 * GET /api/search/posts?tag=digital → PostResponseDto[]
 * Used by the Explore page — replaces the MongoDB searchByTag.
 */
export const searchPostsByTagES = (tag) =>
  api.get('/api/search/posts', { params: { tag } }).then((r) => r.data);
