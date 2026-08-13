import { client } from './client.js';

// Phase 1: список + создание. У пользователей нет update/delete в API.
export function list({ limit, offset } = {}) {
  return client.get('/users', { query: { limit, offset } });
}

export function create({ email, fullName, password }) {
  return client.post('/users', { email, fullName, password });
}
