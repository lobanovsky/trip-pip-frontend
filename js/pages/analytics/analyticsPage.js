import { el } from '../../lib/dom.js';
import { formatMoney } from '../../lib/format.js';
import { barPercent, formatRate, revenueTotals } from '../../lib/analytics.js';
import { defaultReportRange, validateReportRange } from '../../lib/reportRange.js';
import { statusLabel } from '../../ui/statusBadge.js';
import { ApiError } from '../../api/client.js';
import * as analyticsApi from '../../api/analytics.js';
import * as financeApi from '../../api/finance.js';

function metric(label, value) {
  return el('div', { class: 'analytics-metric' }, [
    el('span', { class: 'analytics-metric-label' }, label),
    el('strong', {}, value ?? '—'),
  ]);
}

function widget(title, className = '') {
  const content = el('div', { class: 'analytics-widget-content' });
  const section = el('section', { class: `analytics-widget ${className}`.trim() }, [el('h2', {}, title), content]);
  return { section, content };
}

function setLoading(content) {
  content.replaceChildren(el('p', { class: 'table-status' }, 'Загрузка…'));
}

function setError(content, error) {
  content.replaceChildren(
    el('p', { class: 'table-status table-status-error' }, (error instanceof ApiError && error.message) || 'Не удалось загрузить отчёт'),
  );
}

function bar(label, value, max, detail = String(value)) {
  const width = barPercent(value, max);
  return el('div', { class: 'analytics-bar-row' }, [
    el('div', { class: 'analytics-bar-heading' }, [label ? el('span', {}, label) : null, el('strong', {}, detail)]),
    el('div', { class: 'analytics-bar-track', role: 'img', 'aria-label': label ? `${label}: ${detail}` : detail },
      el('span', { class: 'analytics-bar-fill', style: `width: ${width}%` })),
  ]);
}

function dataTable(headers, rows, className = '') {
  return el(
    'div',
    { class: `data-table-wrap analytics-table ${className}`.trim() },
    el('table', { class: 'data-table' }, [
      el('thead', {}, el('tr', {}, headers.map((header) => el('th', {}, header)))),
      el('tbody', {}, rows),
    ]),
  );
}

function emptyMessage(message) {
  return el('p', { class: 'table-status' }, message);
}

function renderApplications(report) {
  const counts = report.statusCounts || [];
  const max = Math.max(0, ...counts.map((item) => item.count));
  return [
    el('div', { class: 'analytics-metrics' }, [
      metric('Всего заявок', report.total ?? 0),
      metric('Завершено', report.completed ?? 0),
      metric('Отменено', report.cancelled ?? 0),
      metric('Конверсия', formatRate(report.conversionRate)),
      metric('Средний чек', report.averageCheck == null ? 'Недостаточно данных' : formatMoney(report.averageCheck, 'RUB')),
    ]),
    report.total === 0
      ? emptyMessage('За выбранный период заявок нет')
      : el('div', { class: 'analytics-bars' }, counts.map((item) => bar(statusLabel(item.status), item.count, max))),
  ];
}

function renderRevenue(response) {
  const periods = response.items || [];
  if (periods.length === 0) return emptyMessage('За выбранный период финансовых данных нет');
  const totals = revenueTotals(periods);
  return [
    el('div', { class: 'analytics-metrics' }, [
      metric('Доход агентства', formatMoney(totals.agencyIncome, 'RUB')),
      metric('Комиссия', formatMoney(totals.commission, 'RUB')),
      metric('Доп. выгода', formatMoney(totals.bonusIncome, 'RUB')),
      metric('Поступления', formatMoney(totals.receipts, 'RUB')),
      metric('Возвраты', formatMoney(totals.refunds, 'RUB')),
    ]),
    el('a', { href: '/finance/revenue', class: 'analytics-detail-link' }, 'Подробный отчёт по доходу →'),
  ];
}

function renderDirections(response) {
  const items = response.items || [];
  if (items.length === 0) return emptyMessage('Направления за выбранный период отсутствуют');
  const max = Math.max(...items.map((item) => item.applications));
  return dataTable(
    ['Страна', 'Заявки', 'Стоимость'],
    items.map((item) => el('tr', {}, [
      el('td', {}, [item.country, bar('', item.applications, max, `${item.applications} заявок`)]),
      el('td', {}, item.applications),
      el('td', {}, formatMoney(item.priceTotal, 'RUB')),
    ])),
  );
}

function renderOperators(response) {
  const items = response.items || [];
  if (items.length === 0) return emptyMessage('Данных по туроператорам нет');
  const max = Math.max(...items.map((item) => item.applications));
  return dataTable(
    ['Туроператор', 'Заявки', 'Стоимость'],
    items.map((item) => el('tr', {}, [
      el('td', {}, [item.name, bar('', item.applications, max, `${item.applications} заявок`)]),
      el('td', {}, item.applications),
      el('td', {}, formatMoney(item.priceTotal, 'RUB')),
    ])),
  );
}

function inlineBar(value, max, label) {
  return el('div', { class: 'analytics-inline-value' }, [
    el('span', {}, value),
    el('div', { class: 'analytics-bar-track', role: 'img', 'aria-label': `${label}: ${value}` },
      el('span', { class: 'analytics-bar-fill', style: `width: ${barPercent(value, max)}%` })),
  ]);
}

function renderChannels(response) {
  const items = response.items || [];
  if (items.length === 0) return emptyMessage('Данных по каналам привлечения нет');
  const maxTourists = Math.max(...items.map((item) => item.newTourists));
  const maxApplications = Math.max(...items.map((item) => item.applications));
  return dataTable(
    ['Канал', 'Новые туристы', 'Заявки', 'Стоимость'],
    items.map((item) => el('tr', {}, [
      el('td', {}, item.name),
      el('td', {}, inlineBar(item.newTourists, maxTourists, `${item.name}, новые туристы`)),
      el('td', {}, inlineBar(item.applications, maxApplications, `${item.name}, заявки`)),
      el('td', {}, formatMoney(item.priceTotal, 'RUB')),
    ])),
  );
}

function renderRepeatCustomers(report) {
  const customers = report.topRepeatCustomers || [];
  const summary = el('div', { class: 'analytics-metrics' }, [
    metric('Заказчиков за период', report.totalCustomers ?? 0),
    metric('Повторных клиентов', report.repeatCustomers ?? 0),
    metric('Доля повторных', formatRate(report.repeatShare)),
  ]);
  const share = report.repeatShare == null
    ? null
    : el('div', { class: 'analytics-share' }, [
        el('div', { class: 'analytics-bar-track', role: 'img', 'aria-label': `Доля повторных клиентов: ${formatRate(report.repeatShare)}` },
          el('span', { class: 'analytics-bar-fill', style: `width: ${barPercent(report.repeatShare, 1)}%` })),
      ]);
  const top = customers.length === 0
    ? emptyMessage('Повторных клиентов в выбранной аудитории нет')
    : dataTable(
        ['Клиент', 'Неотменённые заявки'],
        customers.map((customer) => el('tr', {}, [
          el('td', {}, el('a', { href: `/tourists/${customer.touristId}` }, customer.fullName)),
          el('td', {}, customer.applications),
        ])),
      );
  return [summary, share, top].filter(Boolean);
}

export function analyticsPage(container) {
  const range = defaultReportRange();
  const fromInput = el('input', { type: 'date' });
  const toInput = el('input', { type: 'date' });
  fromInput.value = range.from;
  toInput.value = range.to;
  const limitSelect = el('select', {}, [5, 10, 20, 50].map((limit) => el('option', { value: limit, selected: limit === 10 }, `Топ-${limit}`)));
  const error = el('div', { class: 'form-error', role: 'alert' });
  error.hidden = true;
  const submit = el('button', { type: 'submit', class: 'btn btn-primary' }, 'Обновить');

  const applications = widget('Заявки и эффективность', 'analytics-widget--wide');
  const revenue = widget('Доход');
  const directions = widget('Направления');
  const operators = widget('Туроператоры');
  const channels = widget('Источники клиентов', 'analytics-widget--wide');
  const repeats = widget('Повторные продажи', 'analytics-widget--wide');
  const widgets = [applications, revenue, directions, operators, channels, repeats];

  const form = el('form', { class: 'analytics-filters', onsubmit: load }, [
    el('div', { class: 'field' }, [el('label', {}, 'Дата от'), fromInput]),
    el('div', { class: 'field' }, [el('label', {}, 'Дата до'), toInput]),
    el('div', { class: 'field' }, [el('label', {}, 'Размер рейтингов'), limitSelect]),
    submit,
  ]);

  container.replaceChildren(el('div', { class: 'page analytics-page' }, [
    el('h1', {}, 'Аналитика'),
    error,
    form,
    el(
      'p',
      { class: 'field-help analytics-help' },
      'Аналитика считается по дате создания заявки или туриста; финансовая сводка — по датам денежных операций.',
    ),
    el('div', { class: 'analytics-grid' }, widgets.map((item) => item.section)),
  ]));

  let requestToken = 0;

  async function load(event) {
    event?.preventDefault();
    const message = validateReportRange(fromInput.value, toInput.value);
    if (message) {
      error.hidden = false;
      error.textContent = message;
      return;
    }

    error.hidden = true;
    submit.disabled = true;
    const token = ++requestToken;
    widgets.forEach((item) => setLoading(item.content));
    const rangeFilters = { from: fromInput.value, to: toInput.value };
    const topFilters = { ...rangeFilters, limit: Number(limitSelect.value) };

    const jobs = [
      loadWidget(applications.content, analyticsApi.getApplicationsReport(rangeFilters), renderApplications, token),
      loadWidget(revenue.content, financeApi.getRevenueReport({ ...rangeFilters, unit: 'month' }), renderRevenue, token),
      loadWidget(directions.content, analyticsApi.getDirectionsReport(topFilters), renderDirections, token),
      loadWidget(operators.content, analyticsApi.getTourOperatorsReport(topFilters), renderOperators, token),
      loadWidget(channels.content, analyticsApi.getChannelsReport(topFilters), renderChannels, token),
      loadWidget(repeats.content, analyticsApi.getRepeatCustomersReport(topFilters), renderRepeatCustomers, token),
    ];
    await Promise.all(jobs);
    if (token === requestToken) submit.disabled = false;
  }

  async function loadWidget(content, promise, render, token) {
    try {
      const response = await promise;
      if (token !== requestToken) return;
      const rendered = render(response);
      content.replaceChildren(...[].concat(rendered));
    } catch (err) {
      if (token === requestToken) setError(content, err);
    }
  }

  load();
}
