import { client } from './client.js';

export function list({ limit, offset } = {}) {
  return client.get('/users', { query: { limit, offset } });
}

export function create({ email, fullName, password }) {
  return client.post('/users', { email, fullName, password });
}

export function update(id, { fullName }) {
  return client.patch(`/users/${encodeURIComponent(id)}`, { fullName });
}
