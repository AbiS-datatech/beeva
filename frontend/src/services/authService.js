import { api, tokenStore } from './apiClient';

export async function register({ name, email, phone, password }) {
  const data = await api.post('/auth/register', { name, email, phone: phone || undefined, password }, { auth: false });
  tokenStore.set(data.token);
  return data.user;
}

export async function login({ email, password }) {
  const data = await api.post('/auth/login', { email, password }, { auth: false });
  tokenStore.set(data.token);
  return data.user;
}

export async function fetchCurrentUser() {
  return (await api.get('/auth/me')).user;
}

export async function updateProfile({ name, phone }) {
  return (await api.put('/auth/me', { name, phone: phone || null })).user;
}

export function logout() {
  tokenStore.clear();
}

export const listAddresses = () => api.get('/addresses');
