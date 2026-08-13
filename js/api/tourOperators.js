import { client } from './client.js';

export function list({ q, limit, offset } = {}) {
  return client.get('/tour-operators', { query: { q, limit, offset } });
}

export function get(id) {
  return client.get(`/tour-operators/${id}`);
}

export function create(input) {
  return client.post('/tour-operators', input);
}

export function update(id, input) {
  return client.patch(`/tour-operators/${id}`, input);
}

export function archive(id) {
  return client.delete(`/tour-operators/${id}`);
}
