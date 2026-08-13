import { client } from './client.js';

// В отличие от остальных справочников, у каналов нет постраничного списка и
// GET по id — сервер всегда отдаёт все каналы агентства сразу
// (см. internal/httpapi/references.go#handleListChannels).
export function list({ activeOnly } = {}) {
  return client.get('/acquisition-channels', { query: { activeOnly: activeOnly ? 'true' : undefined } });
}

export function create({ code, name, sortOrder }) {
  return client.post('/acquisition-channels', { code, name, sortOrder });
}

// Патч «голый» — без Normalize/Validate на сервере, поэтому здесь нет
// version-конфликтов и это не полноценный *Input, как у остальных сущностей.
export function update(id, { name, isActive, sortOrder }) {
  return client.patch(`/acquisition-channels/${id}`, { name, isActive, sortOrder });
}

// В отличие от остальных трёх справочников, это настоящее удаление, а не
// архивация (см. store.DeleteChannel) — связанные записи не теряются
// благодаря ON DELETE SET NULL, но сам канал восстановить нельзя.
export function remove(id) {
  return client.delete(`/acquisition-channels/${id}`);
}
