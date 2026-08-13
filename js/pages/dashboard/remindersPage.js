import { el } from '../../lib/dom.js';
import { getReminders } from '../../api/reminders.js';
import { formatDate, formatPhone } from '../../lib/format.js';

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

export async function remindersPage(container) {
  let withinDays = 90;

  const windowSelect = el('select', {}, [
    el('option', { value: '30' }, 'Ближайшие 30 дней'),
    el('option', { value: '90', selected: true }, 'Ближайшие 90 дней'),
    el('option', { value: '180' }, 'Ближайшие 180 дней'),
    el('option', { value: '365' }, 'Ближайший год'),
  ]);
  windowSelect.addEventListener('change', () => {
    withinDays = Number(windowSelect.value);
    load();
  });

  const documentsList = el('ul', { class: 'reminders-list' });
  const deadlinesList = el('ul', { class: 'reminders-list' });
  const status = el('div', { class: 'table-status' });
  status.hidden = true;

  async function load() {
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

  const header = el('div', { class: 'section-header' }, [el('h1', {}, 'Напоминания'), windowSelect]);

  container.replaceChildren(
    el('div', { class: 'page detail-page' }, [
      header,
      status,
      el('section', {}, [el('h2', {}, 'Истекающие загранпаспорта'), documentsList]),
      el('section', {}, [el('h2', {}, 'Ближайшие дедлайны заявок'), deadlinesList]),
    ]),
  );

  await load();
}
