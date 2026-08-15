import { el } from '../../lib/dom.js';
import { formatMoney } from '../../lib/format.js';
import { formatRevenuePeriod, localISODate, sumMoney } from '../../lib/finance.js';
import * as financeApi from '../../api/finance.js';
import { ApiError } from '../../api/client.js';
import { renderFinanceHeader } from './financeLayout.js';

const COLUMNS = [
  ['receipts', 'Поступления'],
  ['refunds', 'Возвраты'],
  ['transferred', 'Туроператорам'],
  ['bonusIncome', 'Доп. выгода'],
  ['commission', 'Комиссия'],
  ['agencyIncome', 'Доход агентства'],
];

function defaultRange() {
  const today = new Date();
  return { from: `${today.getFullYear()}-01-01`, to: localISODate(today) };
}

export function validateRevenueRange(from, to) {
  if (!from || !to) return 'Укажите начало и конец периода';
  const fromDate = new Date(`${from}T00:00:00`);
  const toDate = new Date(`${to}T00:00:00`);
  if (toDate < fromDate) return 'Дата окончания не может быть раньше даты начала';
  if ((toDate - fromDate) / 86400000 > 5 * 366) return 'Диапазон не может быть больше пяти лет';
  return null;
}

function renderReport(items, unit) {
  if (items.length === 0) return el('p', { class: 'table-status' }, 'За выбранный период данных нет');
  const head = el('thead', {}, el('tr', {}, [el('th', {}, 'Период'), ...COLUMNS.map(([, label]) => el('th', {}, label))]));
  const body = el(
    'tbody',
    {},
    items.map((item) => el('tr', {}, [
      el('td', {}, formatRevenuePeriod(item.period, unit)),
      ...COLUMNS.map(([key]) => el('td', {}, formatMoney(item[key], 'RUB'))),
    ])),
  );
  const foot = el('tfoot', {}, el('tr', {}, [
    el('th', {}, 'Итого'),
    ...COLUMNS.map(([key]) => el('th', {}, formatMoney(sumMoney(items.map((item) => item[key])), 'RUB'))),
  ]));
  return el('div', { class: 'data-table-wrap revenue-table' }, el('table', { class: 'data-table' }, [head, body, foot]));
}

export function revenuePage(container) {
  const range = defaultRange();
  const unitSelect = el('select', {}, [
    el('option', { value: 'month' }, 'По месяцам'),
    el('option', { value: 'quarter' }, 'По кварталам'),
    el('option', { value: 'year' }, 'По годам'),
  ]);
  const fromInput = el('input', { type: 'date', value: range.from });
  const toInput = el('input', { type: 'date', value: range.to });
  fromInput.value = range.from;
  toInput.value = range.to;
  const error = el('div', { class: 'form-error', role: 'alert' });
  error.hidden = true;
  const result = el('div', {}, el('p', { class: 'table-status' }, 'Загрузка…'));
  const submit = el('button', { type: 'submit', class: 'btn btn-primary' }, 'Показать');
  const form = el('form', { class: 'revenue-filters', onsubmit: handleSubmit }, [
    el('div', { class: 'field' }, [el('label', {}, 'Группировка'), unitSelect]),
    el('div', { class: 'field' }, [el('label', {}, 'Дата от'), fromInput]),
    el('div', { class: 'field' }, [el('label', {}, 'Дата до'), toInput]),
    submit,
  ]);

  async function handleSubmit(event) {
    event?.preventDefault();
    const message = validateRevenueRange(fromInput.value, toInput.value);
    if (message) {
      error.hidden = false;
      error.textContent = message;
      return;
    }
    error.hidden = true;
    submit.disabled = true;
    result.replaceChildren(el('p', { class: 'table-status' }, 'Загрузка…'));
    try {
      const response = await financeApi.getRevenueReport({ unit: unitSelect.value, from: fromInput.value, to: toInput.value });
      result.replaceChildren(renderReport(response.items || [], unitSelect.value));
    } catch (err) {
      result.replaceChildren(el('p', { class: 'table-status table-status-error' }, (err instanceof ApiError && err.message) || 'Не удалось загрузить отчёт'));
    } finally {
      submit.disabled = false;
    }
  }

  const help = el(
    'p',
    { class: 'field-help revenue-help' },
    'Комиссия заявки относится к периоду последнего перевода туроператору. Отчёт предназначен для управленческого учёта.',
  );
  container.replaceChildren(el('div', { class: 'page finance-page' }, [...renderFinanceHeader('revenue'), error, form, help, result]));
  handleSubmit();
}
