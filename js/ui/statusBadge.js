import { el } from '../lib/dom.js';

// RU-лейблы статусов заявки. Список статусов и допустимые переходы всегда
// приходят с сервера через /api/references — здесь только текст бейджа для
// значений, которые реально существуют в текущем контракте.
const STATUS_LABELS = {
  inquiry: 'Обращение',
  selection: 'Подбор',
  approval: 'Согласование',
  booked: 'Забронировано',
  preparation: 'Подготовка',
  completed: 'Завершено',
  cancelled: 'Отменено',
};

export function statusLabel(status) {
  return STATUS_LABELS[status] || status;
}

export function statusBadge(status) {
  return el('span', { class: `status-badge status-${status}` }, statusLabel(status));
}
