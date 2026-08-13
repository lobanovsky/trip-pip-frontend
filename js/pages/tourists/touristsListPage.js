import { el } from '../../lib/dom.js';
import { createDataTable } from '../../ui/table.js';
import { confirmDialog } from '../../ui/confirmDialog.js';
import { toast } from '../../ui/toast.js';
import { ApiError } from '../../api/client.js';
import * as touristsApi from '../../api/tourists.js';
import { touristFullName, loadChannelOptions } from './touristFields.js';
import { formatPhone, formatDate } from '../../lib/format.js';

export async function touristsListPage(container) {
  const channelOptions = await loadChannelOptions().catch(() => []);

  async function handleArchive(row) {
    const confirmed = await confirmDialog({
      title: 'Архивировать?',
      message: `Точно архивировать «${touristFullName(row)}»?`,
      confirmLabel: 'Архивировать',
      danger: true,
    });
    if (!confirmed) return;

    try {
      await touristsApi.archive(row.id);
      toast.success('Турист архивирован');
      dataTable.refresh();
    } catch (err) {
      toast.error((err instanceof ApiError && err.message) || 'Не удалось архивировать');
    }
  }

  const dataTable = createDataTable({
    columns: [
      { key: 'fullName', label: 'ФИО', render: (row) => el('a', { href: `/tourists/${row.id}` }, touristFullName(row)) },
      { key: 'phone', label: 'Телефон', render: (row) => formatPhone(row.phone) },
      { key: 'email', label: 'Email' },
      { key: 'intlPassportNumber', label: 'Загранпаспорт' },
      { key: 'intlPassportExpiryDate', label: 'Срок действия', render: (row) => formatDate(row.intlPassportExpiryDate) },
    ],
    fetchPage: (params) => touristsApi.list(params),
    rowActions: (row) =>
      el('span', { class: 'row-actions' }, [
        el('a', { href: `/tourists/${row.id}/edit`, class: 'btn btn-ghost' }, 'Изменить'),
        el('button', { type: 'button', class: 'btn btn-ghost', onclick: () => handleArchive(row) }, 'Архивировать'),
      ]),
    getRowKey: (row) => row.id,
    emptyMessage: 'Туристы не найдены',
  });

  const searchInput = el('input', { type: 'search', placeholder: 'Поиск по имени, телефону, email' });
  let debounce;
  searchInput.addEventListener('input', () => {
    clearTimeout(debounce);
    debounce = setTimeout(() => dataTable.setFilters({ q: searchInput.value }), 300);
  });

  const channelSelect = el(
    'select',
    {},
    [el('option', { value: '' }, 'Все каналы'), ...channelOptions.map((opt) => el('option', { value: opt.value }, opt.label))],
  );
  channelSelect.addEventListener('change', () => dataTable.setFilters({ channelId: channelSelect.value }));

  const expirySelect = el('select', {}, [
    el('option', { value: '' }, 'Загранпаспорт: любой срок'),
    el('option', { value: '30' }, 'Истекает в течение 30 дней'),
    el('option', { value: '90' }, 'Истекает в течение 90 дней'),
    el('option', { value: '180' }, 'Истекает в течение 180 дней'),
  ]);
  expirySelect.addEventListener('change', () => dataTable.setFilters({ expiringInDays: expirySelect.value }));

  const toolbar = el('div', { class: 'table-toolbar' }, [
    el('div', { class: 'field field--search' }, [el('label', { class: 'visually-hidden' }, 'Поиск'), searchInput]),
    el('div', { class: 'field field--inline' }, [el('label', {}, 'Канал'), channelSelect]),
    el('div', { class: 'field field--inline' }, [el('label', {}, 'Загранпаспорт'), expirySelect]),
  ]);

  const header = el('div', { class: 'section-header' }, [
    el('h1', {}, 'Туристы'),
    el('a', { href: '/tourists/new', class: 'btn btn-primary' }, 'Добавить'),
  ]);

  container.replaceChildren(el('div', { class: 'page' }, [header, toolbar, dataTable.element]));
}
