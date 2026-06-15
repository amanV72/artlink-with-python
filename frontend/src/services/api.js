import axios from 'axios';
import { jwtDecode } from 'jwt-decode';

const GATEWAY_URL = 'http://localhost:8080/api';
const KEYCLOAK_URL = 'http://localhost:8440/realms/artlink-app/protocol/openid-connect/token';
const CLIENT_ID = 'oauth2-artlink-pkce'; 

export const getUserIdFromToken = () => {
  const token = localStorage.getItem('token');
  if (!token) return null;
  try {
    const decoded = jwtDecode(token);
    return decoded.sub; // Keycloak stores user ID in the 'sub' claim
  } catch (e) {
    return null;
  }
};

export const getUsernameFromToken = () => {
  const token = localStorage.getItem('token');
  if (!token) return null;
  try {
    const decoded = jwtDecode(token);
    return decoded.preferred_username;
  } catch (error) {
    console.error('Failed to decode token:', error);
    return null;
  }
};

export const login = async (username, password) => {
  const params = new URLSearchParams();
  params.append('grant_type', 'password');
  params.append('client_id', CLIENT_ID);
  params.append('username', username);
  params.append('password', password);

  const response = await axios.post(KEYCLOAK_URL, params, {
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
  });

  if (response.data && response.data.access_token) {
    localStorage.setItem('token', response.data.access_token);
  }
  return response.data;
};

export const logout = () => {
  localStorage.removeItem('token');
  window.location.href = '/login';
};

const apiClient = axios.create({
  baseURL: GATEWAY_URL,
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  const userId = getUserIdFromToken();
  if (userId) {
    config.headers['X-User-ID'] = userId;
  }
  return config;
}, (error) => Promise.reject(error));

export const postService = {
  getFeed: () => apiClient.get('/posts/feed'),
  createPost: (data) => apiClient.post('/posts', data),
  getExplore: () => apiClient.get('/posts/search?tag='), 
  toggleLike: (postId) => apiClient.post(`/posts/${postId}/like`),
  getComments: (postId) => apiClient.get(`/posts/${postId}/comments`),
  addComment: (postId, content) => apiClient.post(`/posts/${postId}/comments`, { content }),
  getUserPostsById: (targetUserId) => apiClient.get(`/posts/user/${targetUserId}`)
};

export const userService = {
  getProfile: (userId) => apiClient.get(`/users/${userId}`),
  followUser: (userId) => apiClient.post(`/users/${userId}/follow`),
  registerUser: (userData) => axios.post(`${GATEWAY_URL}/users`, userData), // Unauthenticated
  getCategories: () => apiClient.get(`/categories`),
  updateProfile: (userId, data) => apiClient.put(`/users/${userId}`, data)
};

export const mediaService = {
  uploadMedia: async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return apiClient.post('/media/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  }
};

export default apiClient;
