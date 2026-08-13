import { client } from './client.js';

// filters: {q, channelId, partnerId, expiringInDays, expiringBefore, sort, limit, offset}
// Списки маскируют номера документов — сервер сам решает, что скрыть; полные
// значения приходят только из get(id).
export function list(filters = {}) {
  return client.get('/tourists', { query: filters });
}

export function get(id) {
  return client.get(`/tourists/${id}`);
}

export function create(input) {
  return client.post('/tourists', input);
}

// version — из Tourist.version при GET; сервер отвечает version_conflict,
// если запись успели изменить параллельно.
export function update(id, input, version) {
  return client.patch(`/tourists/${id}`, input, { query: { version } });
}

export function archive(id) {
  return client.delete(`/tourists/${id}`);
}

export function applications(id, { limit, offset } = {}) {
  return client.get(`/tourists/${id}/applications`, { query: { limit, offset } });
}

export function history(id, { limit, offset } = {}) {
  return client.get(`/tourists/${id}/history`, { query: { limit, offset } });
}
