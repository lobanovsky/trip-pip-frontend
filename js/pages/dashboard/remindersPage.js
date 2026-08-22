import { el } from '../../lib/dom.js';
import { getReminders } from '../../api/reminders.js';
import * as applicationsApi from '../../api/applications.js';
import * as financeApi from '../../api/finance.js';
import { formatDate, formatMoney, formatPhone } from '../../lib/format.js';
import { statusBadge } from '../../ui/statusBadge.js';
import { countryFlag, destinationLabel } from '../applications/applicationListLogic.js';
import { ACTIVE_APPLICATION_FILTERS, RECENT_APPLICATION_FILTERS, yearlyAgencyIncome } from './overviewLogic.js';

const DEADLINE_KIND_LABELS = {
  booking: 'Бронирование',
  payment: 'Оплата',
  documents: 'Документы',
  visa: 'Виза',
  departure: 'Вылет',
  return: 'Возвращение',
  other: 'Другое',
};

function daysLeftLabel(daysLeft) {
  if (daysLeft < 0) return `просрочено на ${Math.abs(daysLeft)} дн.`;
  if (daysLeft === 0) return 'сегодня';
  return `через ${daysLeft} дн.`;
}

function daysLeftClass(daysLeft) {
  if (daysLeft < 0) return 'reminder-overdue';
  if (daysLeft <= 7) return 'reminder-soon';
  return '';
}

function metricCard(label) {
  const value = el('strong', {}, '—');
  const message = el('span', { class: 'overview-metric-message' });
  return {
    element: el('div', { class: 'overview-metric' }, [el('span', { class: 'overview-metric-label' }, label), value, message]),
    setLoading() {
      value.textContent = '…';
      message.textContent = '';
    },
    setValue(nextValue) {
      value.textContent = nextValue;
      message.textContent = '';
    },
    setError() {
      value.textContent = '—';
      message.textContent = 'Не удалось загрузить';
    },
  };
}

function renderRecentApplications(items) {
  if (items.length === 0) return el('p', { class: 'table-status' }, 'Заявок пока нет');

  const rows = items.map((application) => {
    const flag = countryFlag(application.countryCode);
    return el('tr', {}, [
      el('td', {}, el('a', { href: `/applications/${application.id}` }, `№ ${application.number}`)),
      el('td', {}, statusBadge(application.status)),
      el('td', {}, el('div', { class: 'overview-destination' }, [
        flag ? el('span', { 'aria-hidden': 'true' }, flag) : null,
        destinationLabel(application),
      ])),
      el('td', {}, `${formatDate(application.departDate) || '—'} – ${formatDate(application.returnDate) || '—'}`),
    ]);
  });

  return el('div', { class: 'data-table-wrap overview-applications-table' }, el('table', { class: 'data-table' }, [
    el('thead', {}, el('tr', {}, [
      el('th', {}, '№'),
      el('th', {}, 'Статус'),
      el('th', {}, 'Направление'),
      el('th', {}, 'Даты'),
    ])),
    el('tbody', {}, rows),
  ]));
}

export async function overviewPage(container) {
  let withinDays = 90;

  const activeApplications = metricCard('Активные заявки');
  const yearlyIncome = metricCard('Доход агентства за текущий год');
  const recentApplications = el('div', {}, el('p', { class: 'table-status' }, 'Загрузка…'));

  const windowSelect = el('select', {}, [
    el('option', { value: '30' }, 'Ближайшие 30 дней'),
    el('option', { value: '90', selected: true }, 'Ближайшие 90 дней'),
    el('option', { value: '180' }, 'Ближайшие 180 дней'),
    el('option', { value: '365' }, 'Ближайший год'),
  ]);
  windowSelect.addEventListener('change', () => {
    withinDays = Number(windowSelect.value);
    loadReminders();
  });

  const documentsList = el('ul', { class: 'reminders-list' });
  const deadlinesList = el('ul', { class: 'reminders-list' });
  const status = el('div', { class: 'table-status' });
  status.hidden = true;

  async function loadReminders() {
    documentsList.replaceChildren(el('li', { class: 'placeholder-page' }, 'Загрузка…'));
    deadlinesList.replaceChildren(el('li', { class: 'placeholder-page' }, 'Загрузка…'));
    status.hidden = true;

    try {
      const data = await getReminders(withinDays);
      renderDocuments(data.expiringDocuments || []);
      renderDeadlines(data.upcomingDeadlines || []);
    } catch (err) {
      status.hidden = false;
      status.className = 'table-status table-status-error';
      status.textContent = (err && err.message) || 'Не удалось загрузить напоминания';
      documentsList.replaceChildren();
      deadlinesList.replaceChildren();
    }
  }

  async function loadActiveApplications() {
    activeApplications.setLoading();
    try {
      const response = await applicationsApi.list(ACTIVE_APPLICATION_FILTERS);
      activeApplications.setValue(String(response.total ?? 0));
    } catch {
      activeApplications.setError();
    }
  }

  async function loadYearlyIncome() {
    yearlyIncome.setLoading();
    try {
      const response = await financeApi.getRevenueReport({ unit: 'year' });
      yearlyIncome.setValue(formatMoney(yearlyAgencyIncome(response.items), 'RUB'));
    } catch {
      yearlyIncome.setError();
    }
  }

  async function loadRecentApplications() {
    recentApplications.replaceChildren(el('p', { class: 'table-status' }, 'Загрузка…'));
    try {
      const response = await applicationsApi.list(RECENT_APPLICATION_FILTERS);
      recentApplications.replaceChildren(renderRecentApplications(response.items || []));
    } catch (err) {
      recentApplications.replaceChildren(
        el('p', { class: 'table-status table-status-error' }, (err && err.message) || 'Не удалось загрузить заявки'),
      );
    }
  }

  function renderDocuments(items) {
    if (items.length === 0) {
      documentsList.replaceChildren(el('li', { class: 'placeholder-page' }, 'Нет документов, истекающих в этот период'));
      return;
    }
    documentsList.replaceChildren(
      ...items.map((doc) =>
        el('li', { class: `reminder-item ${daysLeftClass(doc.daysLeft)}` }, [
          el('a', { href: `/tourists/${doc.touristId}` }, doc.fullName),
          ` — загранпаспорт до ${formatDate(doc.expiryDate)} (${daysLeftLabel(doc.daysLeft)})`,
          doc.phone ? ` · ${formatPhone(doc.phone)}` : '',
        ]),
      ),
    );
  }

  function renderDeadlines(items) {
    if (items.length === 0) {
      deadlinesList.replaceChildren(el('li', { class: 'placeholder-page' }, 'Нет дедлайнов в этот период'));
      return;
    }
    deadlinesList.replaceChildren(
      ...items.map((d) =>
        el('li', { class: `reminder-item ${daysLeftClass(d.daysLeft)}` }, [
          el('a', { href: `/applications/${d.applicationId}` }, `№ ${d.applicationNumber}`),
          ` — ${DEADLINE_KIND_LABELS[d.kind] || d.kind} до ${formatDate(d.dueDate)} (${daysLeftLabel(d.daysLeft)})`,
          d.note ? ` — ${d.note}` : '',
        ]),
      ),
    );
  }

  const remindersHeader = el('div', { class: 'overview-section-header' }, [el('h2', {}, 'Напоминания'), windowSelect]);
  const recentHeader = el('div', { class: 'overview-section-header' }, [
    el('h2', {}, 'Последние заявки'),
    el('a', { href: '/applications' }, 'Все заявки →'),
  ]);

  container.replaceChildren(
    el('div', { class: 'page detail-page overview-page' }, [
      el('h1', {}, 'Обзор'),
      el('div', { class: 'overview-metrics' }, [activeApplications.element, yearlyIncome.element]),
      el('section', { class: 'overview-recent' }, [recentHeader, recentApplications]),
      remindersHeader,
      status,
      el('div', { class: 'overview-reminders-grid' }, [
        el('section', {}, [el('h2', {}, 'Истекающие загранпаспорта'), documentsList]),
        el('section', {}, [el('h2', {}, 'Ближайшие дедлайны заявок'), deadlinesList]),
      ]),
    ]),
  );

  await Promise.allSettled([
    loadActiveApplications(),
    loadYearlyIncome(),
    loadRecentApplications(),
    loadReminders(),
  ]);
}
