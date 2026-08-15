import { el } from '../../lib/dom.js';
import { createDataTable } from '../../ui/table.js';
import { createSearchField, createSelectField } from '../../ui/tableToolbar.js';
import { statusBadge, statusLabel } from '../../ui/statusBadge.js';
import { paymentStatusLabel } from '../../lib/finance.js';
import { confirmDialog } from '../../ui/confirmDialog.js';
import { toast } from '../../ui/toast.js';
import { ApiError } from '../../api/client.js';
import * as applicationsApi from '../../api/applications.js';
import { getReferences } from '../../api/references.js';
import { formatDate, formatMoney } from '../../lib/format.js';

export async function applicationsListPage(container) {
  const references = await getReferences().catch(() => ({ applicationStatuses: [] }));

  async function handleArchive(row) {
    const confirmed = await confirmDialog({
      title: 'Архивировать?',
      message: `Точно архивировать заявку № ${row.number}?`,
      confirmLabel: 'Архивировать',
      danger: true,
    });
    if (!confirmed) return;

    try {
      await applicationsApi.archive(row.id);
      toast.success('Заявка архивирована');
      dataTable.refresh();
    } catch (err) {
      toast.error((err instanceof ApiError && err.message) || 'Не удалось архивировать');
    }
  }

  const dataTable = createDataTable({
    columns: [
      { key: 'number', label: '№', render: (row) => el('a', { href: `/applications/${row.id}` }, row.number) },
      { key: 'status', label: 'Статус', render: (row) => statusBadge(row.status) },
      { key: 'destination', label: 'Направление', render: (row) => [row.country, row.resort].filter(Boolean).join(', ') || '—' },
      { key: 'dates', label: 'Даты', render: (row) => `${formatDate(row.departDate) || '—'} – ${formatDate(row.returnDate) || '—'}` },
      { key: 'priceTotal', label: 'Стоимость', render: (row) => formatMoney(row.priceTotal, row.currency) },
    ],
    fetchPage: (params) => applicationsApi.list(params),
    rowActions: (row) =>
      el('span', { class: 'row-actions' }, [
        el('a', { href: `/applications/${row.id}/edit`, class: 'btn btn-ghost' }, 'Изменить'),
        el('button', { type: 'button', class: 'btn btn-ghost', onclick: () => handleArchive(row) }, 'Архивировать'),
      ]),
    getRowKey: (row) => row.id,
    emptyMessage: 'Заявки не найдены',
  });

  const departFromInput = el('input', { type: 'date' });
  departFromInput.addEventListener('change', () => dataTable.setFilters({ departFrom: departFromInput.value }));

  const departToInput = el('input', { type: 'date' });
  departToInput.addEventListener('change', () => dataTable.setFilters({ departTo: departToInput.value }));

  const toolbar = el('div', { class: 'table-toolbar' }, [
    createSearchField({
      placeholder: 'Поиск по номеру, направлению…',
      onSearch: (q) => dataTable.setFilters({ q }),
    }),
    createSelectField({
      label: 'Статус',
      options: [
        { value: '', label: 'Все статусы' },
        ...(references.applicationStatuses || []).map((status) => ({ value: status, label: statusLabel(status) })),
      ],
      onChange: (status) => dataTable.setFilters({ status }),
    }),
    createSelectField({
      label: 'Оплата',
      options: [
        { value: '', label: 'Любой статус оплаты' },
        ...(references.applicationPaymentStatuses || []).map((status) => ({ value: status, label: paymentStatusLabel(status) })),
      ],
      onChange: (paymentStatus) => dataTable.setFilters({ paymentStatus }),
    }),
    el('div', { class: 'field' }, [el('label', {}, 'Вылет от'), departFromInput]),
    el('div', { class: 'field' }, [el('label', {}, 'Вылет до'), departToInput]),
  ]);

  const header = el('div', { class: 'section-header' }, [
    el('h1', {}, 'Заявки'),
    el('a', { href: '/applications/new', class: 'btn btn-primary' }, 'Добавить'),
  ]);

  container.replaceChildren(el('div', { class: 'page' }, [header, toolbar, dataTable.element]));
}
