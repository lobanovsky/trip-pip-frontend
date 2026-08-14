import { el } from '../../lib/dom.js';
import { createDataTable } from '../../ui/table.js';
import { createSearchField, createSelectField } from '../../ui/tableToolbar.js';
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

  const toolbar = el('div', { class: 'table-toolbar' }, [
    createSearchField({
      placeholder: 'Поиск по имени, телефону, email',
      onSearch: (q) => dataTable.setFilters({ q }),
    }),
    createSelectField({
      label: 'Канал',
      options: [{ value: '', label: 'Все каналы' }, ...channelOptions],
      onChange: (channelId) => dataTable.setFilters({ channelId }),
    }),
    createSelectField({
      label: 'Загранпаспорт',
      options: [
        { value: '', label: 'Загранпаспорт: любой срок' },
        { value: '30', label: 'Истекает в течение 30 дней' },
        { value: '90', label: 'Истекает в течение 90 дней' },
        { value: '180', label: 'Истекает в течение 180 дней' },
      ],
      onChange: (expiringInDays) => dataTable.setFilters({ expiringInDays }),
    }),
  ]);

  const header = el('div', { class: 'section-header' }, [
    el('h1', {}, 'Туристы'),
    el('a', { href: '/tourists/new', class: 'btn btn-primary' }, 'Добавить'),
  ]);

  container.replaceChildren(el('div', { class: 'page' }, [header, toolbar, dataTable.element]));
}
