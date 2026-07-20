// public/js/api.js
// Thin wrapper around fetch() for talking to the Express backend.
// Automatically attaches the JWT (if present) and parses JSON responses.

const API_BASE = '/api';

function getToken() {
  return localStorage.getItem('token');
}

async function request(method, path, body) {
  const headers = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined
  });

  let data = null;
  try { data = await res.json(); } catch (e) { /* no body */ }

  if (!res.ok) {
    const message = (data && data.error) || `Request failed (${res.status})`;
    throw new Error(message);
  }
  return data;
}

const api = {
  register: (payload) => request('POST', '/auth/register', payload),
  login: (payload) => request('POST', '/auth/login', payload),

  getProfile: (id) => request('GET', `/users/${id}`),
  updateProfile: (payload) => request('PUT', '/users/me', payload),
  follow: (id) => request('POST', `/users/${id}/follow`),
  unfollow: (id) => request('DELETE', `/users/${id}/follow`),

  getFeed: () => request('GET', '/posts'),
  createPost: (content) => request('POST', '/posts', { content }),
  deletePost: (id) => request('DELETE', `/posts/${id}`),
  likePost: (id) => request('POST', `/posts/${id}/like`),
  unlikePost: (id) => request('DELETE', `/posts/${id}/like`),

  getComments: (postId) => request('GET', `/posts/${postId}/comments`),
  addComment: (postId, content) => request('POST', `/posts/${postId}/comments`, { content })
};
