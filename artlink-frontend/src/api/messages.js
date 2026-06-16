import api from './axios';

const BASE = '/api';

/* ── Conversations ─────────────────────────────────────────── */
export const getConversations = () =>
  api.get(`${BASE}/conversation`).then((r) => r.data);

export const getConversationDetails = (convId) =>
  api.get(`${BASE}/conversation/${convId}`).then((r) => r.data);

/** Create a group (community) conversation */
export const createGroup = (payload) =>
  api.post(`${BASE}/conversation/group`, payload).then((r) => r.data);
// payload: { name: string, memberIds: string[] }

/** List ALL communities for discovery (with isMember flag) */
export const getAllGroups = () =>
  api.get(`${BASE}/conversation/all-groups`).then((r) => r.data);

/** Join a community by conversationId */
export const joinCommunity = (conversationId) =>
  api.post(`${BASE}/conversation/join/${conversationId}`).then((r) => r.data);

/* ── Messages (REST) ─────────────────────────────────────────── */
export const getMessages = (conversationId, page = 0, size = 30) =>
  api.get(`${BASE}/message/conversation/${conversationId}`, {
    params: { page, size },
  }).then((r) => r.data);

export const sendMessageRest = (payload) =>
  api.post(`${BASE}/message`, payload).then((r) => r.data);
// payload: { recipientId?, conversationId?, content }
