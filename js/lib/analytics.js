import { sumMoney } from './finance.js';

export function formatRate(value) {
  if (value === undefined || value === null) return 'Недостаточно данных';
  return new Intl.NumberFormat('ru-RU', { style: 'percent', maximumFractionDigits: 1 }).format(value);
}

export function barPercent(value, max) {
  if (!Number.isFinite(Number(value)) || !Number.isFinite(Number(max)) || Number(max) <= 0) return 0;
  return Math.max(0, Math.min(100, (Number(value) / Number(max)) * 100));
}

export function revenueTotals(periods) {
  const keys = ['receipts', 'refunds', 'transferred', 'bonusIncome', 'commission', 'agencyIncome'];
  return Object.fromEntries(keys.map((key) => [key, sumMoney(periods.map((period) => period[key]))]));
}
