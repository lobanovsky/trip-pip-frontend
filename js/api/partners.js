import { client } from './client.js';

export function list({ q, limit, offset } = {}) {
  return client.get('/partners', { query: { q, limit, offset } });
}

export function get(id) {
  return client.get(`/partners/${id}`);
}

export function create(input) {
  return client.post('/partners', input);
}

export function update(id, input) {
  return client.patch(`/partners/${id}`, input);
}

export function archive(id) {
  return client.delete(`/partners/${id}`);
}
