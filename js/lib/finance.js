import { formatMoney } from './format.js';

const TRANSACTION_KIND_LABELS = {
  receipt: 'Поступление',
  operator_transfer: 'Перевод туроператору',
  refund: 'Возврат плательщику',
  bonus_income: 'Дополнительная выгода',
};

const PAYMENT_METHOD_LABELS = {
  cash: 'Наличные',
  bank_transfer: 'Банковский перевод',
  card_acquiring: 'Эквайринг',
};

const PAYMENT_STATUS_LABELS = {
  unpaid: 'Не оплачено',
  partial: 'Частично оплачено',
  paid: 'Оплачено',
  overpaid: 'Переплата',
};

export function transactionKindLabel(kind) {
  return TRANSACTION_KIND_LABELS[kind] || kind;
}

export function paymentMethodLabel(method) {
  return PAYMENT_METHOD_LABELS[method] || method;
}

export function paymentStatusLabel(status) {
  return PAYMENT_STATUS_LABELS[status] || 'Стоимость не указана';
}

export function transactionDirection(kind) {
  return kind === 'receipt' || kind === 'bonus_income' ? 1 : -1;
}

export function formatTransactionAmount(transaction) {
  const sign = transactionDirection(transaction.kind) > 0 ? '+' : '−';
  return `${sign}${formatMoney(transaction.amount, 'RUB')}`;
}

export function moneyToCents(value) {
  const match = /^(-?)(\d+)(?:\.(\d{1,2}))?$/.exec(String(value ?? '').trim());
  if (!match) return 0;
  const cents = Number(match[2]) * 100 + Number((match[3] || '').padEnd(2, '0'));
  return match[1] ? -cents : cents;
}

export function centsToMoney(cents) {
  const sign = cents < 0 ? '-' : '';
  const absolute = Math.abs(cents);
  return `${sign}${Math.floor(absolute / 100)}.${String(absolute % 100).padStart(2, '0')}`;
}

export function sumMoney(values) {
  return centsToMoney(values.reduce((sum, value) => sum + moneyToCents(value), 0));
}

export function formatRevenuePeriod(period, unit) {
  const match = /^(\d{4})-(\d{2})-\d{2}$/.exec(period || '');
  if (!match) return period || '';
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (unit === 'year') return String(year);
  if (unit === 'quarter') return `${Math.floor((month - 1) / 3) + 1} квартал ${year}`;
  return new Intl.DateTimeFormat('ru-RU', { month: 'long', year: 'numeric' }).format(new Date(year, month - 1, 1));
}

export function localISODate(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function shortId(id) {
  return id ? `${id.slice(0, 8)}…` : '—';
}
