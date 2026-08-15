import { client } from './client.js';

// filters: {q, status, touristId, tourOperatorId, channelId, managerUserId,
//           departFrom, departTo, paymentStatus, sort, limit, offset}
export function list(filters = {}) {
  return client.get('/applications', { query: filters });
}

export function get(id) {
  return client.get(`/applications/${id}`);
}

// input: ApplicationInput + touristIds (спутники; заказчик добавляется
// сервером автоматически — см. store.replaceApplicationTourists).
export function create(input) {
  return client.post('/applications', input);
}

export function update(id, input, version) {
  return client.patch(`/applications/${id}`, input, { query: { version } });
}

export function archive(id) {
  return client.delete(`/applications/${id}`);
}

export function changeStatus(id, status, cancelReason) {
  return client.post(`/applications/${id}/status`, { status, cancelReason });
}

// Возвращает {tourists: [...]}, а не саму заявку.
export function setTourists(id, touristIds) {
  return client.put(`/applications/${id}/tourists`, { touristIds });
}

export function history(id, { limit, offset } = {}) {
  return client.get(`/applications/${id}/history`, { query: { limit, offset } });
}

export const deadlines = {
  list: (applicationId) => client.get(`/applications/${applicationId}/deadlines`),
  create: (applicationId, { kind, dueDate, note }) => client.post(`/applications/${applicationId}/deadlines`, { kind, dueDate, note }),
  update: (applicationId, deadlineId, { dueDate, note, completed }) =>
    client.patch(`/applications/${applicationId}/deadlines/${deadlineId}`, { dueDate, note, completed }),
  remove: (applicationId, deadlineId) => client.delete(`/applications/${applicationId}/deadlines/${deadlineId}`),
};
