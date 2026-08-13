import { client } from './client.js';

export function list({ q, kind, limit, offset } = {}) {
  return client.get('/payers', { query: { q, kind, limit, offset } });
}

export function get(id) {
  return client.get(`/payers/${id}`);
}

export function create(input) {
  return client.post('/payers', input);
}

export function update(id, input) {
  return client.patch(`/payers/${id}`, input);
}

export function archive(id) {
  return client.delete(`/payers/${id}`);
}
