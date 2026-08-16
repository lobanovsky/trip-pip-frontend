import { localISODate } from './finance.js';

export function defaultReportRange(date = new Date()) {
  return { from: `${date.getFullYear()}-01-01`, to: localISODate(date) };
}

export function validateReportRange(from, to) {
  if (!from || !to) return 'Укажите начало и конец периода';
  const fromDate = new Date(`${from}T00:00:00`);
  const toDate = new Date(`${to}T00:00:00`);
  if (toDate < fromDate) return 'Дата окончания не может быть раньше даты начала';
  if ((toDate - fromDate) / 86400000 > 5 * 366) return 'Диапазон не может быть больше пяти лет';
  return null;
}
