import { api } from './api.js';

async function getUser(response) {
  return response.data.user;
}

export async function register(credentials) {
  return getUser(await api.post('/auth/register', credentials));
}

export async function login(credentials) {
  return getUser(await api.post('/auth/login', credentials));
}

export async function getCurrentUser({ signal } = {}) {
  return getUser(await api.get('/auth/me', { signal }));
}

export async function logout() {
  return api.post('/auth/logout');
}
