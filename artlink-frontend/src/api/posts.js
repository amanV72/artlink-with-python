import api from './axios';

/* ── Feed ───────────────────────────────────────────────── */
export const getFeed = () =>
  api.get('/api/posts/feed').then((r) => r.data);

/* ── Single post ────────────────────────────────────────── */
export const getPost = (postId) =>
  api.get(`/api/posts/${postId}`).then((r) => r.data);

/* ── User posts ─────────────────────────────────────────── */
export const getUserPosts = (userId) =>
  api.get(`/api/posts/user/${userId}`).then((r) => r.data);

/* ── Create post ────────────────────────────────────────── */
// postData: { caption, tags: [], mediaDto: [{ id, url, type }] }
export const createPost = (postData) =>
  api.post('/api/posts', postData).then((r) => r.data);

/* ── Delete post ────────────────────────────────────────── */
export const deletePost = (postId) =>
  api.delete(`/api/posts/${postId}`);

/* ── Likes ──────────────────────────────────────────────── */
export const toggleLike = (postId) =>
  api.post(`/api/posts/${postId}/like`).then((r) => r.data);

export const getLikeStatus = (postId) =>
  api.get(`/api/posts/${postId}/like/status`).then((r) => r.data);

/* ── Comments ───────────────────────────────────────────── */
export const getComments = (postId, page = 0, size = 20) =>
  api.get(`/api/posts/${postId}/comments`, { params: { page, size } }).then((r) => r.data);

export const getReplies = (postId, commentId, page = 0, size = 10) =>
  api
    .get(`/api/posts/${postId}/comments/${commentId}/replies`, { params: { page, size } })
    .then((r) => r.data);

export const addComment = (postId, content, parentCommentId = null) =>
  api
    .post(`/api/posts/${postId}/comments`, { content, parentCommentId })
    .then((r) => r.data);

export const editComment = (postId, commentId, content) =>
  api.patch(`/api/posts/${postId}/comments/${commentId}`, { content }).then((r) => r.data);

export const deleteComment = (postId, commentId) =>
  api.delete(`/api/posts/${postId}/comments/${commentId}`);

/* ── Search by tag ──────────────────────────────────────── */
export const searchByTag = (tag) =>
  api.get('/api/posts/search', { params: { tag } }).then((r) => r.data);
