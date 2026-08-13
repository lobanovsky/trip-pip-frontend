import { client } from './client.js';

export function login(email, password) {
  return client.post('/auth/login', { email, password });
}

export function logout() {
  return client.post('/auth/logout');
}

export function getSession() {
  return client.get('/auth/session');
}
