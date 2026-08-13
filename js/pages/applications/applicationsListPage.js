import { el } from '../../lib/dom.js';
import { createDataTable } from '../../ui/table.js';
import { statusBadge, statusLabel } from '../../ui/statusBadge.js';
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

  const searchInput = el('input', { type: 'search', placeholder: 'Поиск по номеру, направлению…' });
  let debounce;
  searchInput.addEventListener('input', () => {
    clearTimeout(debounce);
    debounce = setTimeout(() => dataTable.setFilters({ q: searchInput.value }), 300);
  });

  const statusSelect = el(
    'select',
    {},
    [
      el('option', { value: '' }, 'Все статусы'),
      ...(references.applicationStatuses || []).map((status) => el('option', { value: status }, statusLabel(status))),
    ],
  );
  statusSelect.addEventListener('change', () => dataTable.setFilters({ status: statusSelect.value }));

  const departFromInput = el('input', { type: 'date' });
  departFromInput.addEventListener('change', () => dataTable.setFilters({ departFrom: departFromInput.value }));

  const departToInput = el('input', { type: 'date' });
  departToInput.addEventListener('change', () => dataTable.setFilters({ departTo: departToInput.value }));

  const toolbar = el('div', { class: 'table-toolbar' }, [
    el('div', { class: 'field field--search' }, [el('label', { class: 'visually-hidden' }, 'Поиск'), searchInput]),
    el('div', { class: 'field field--inline' }, [el('label', {}, 'Статус'), statusSelect]),
    el('div', { class: 'field' }, [el('label', {}, 'Вылет от'), departFromInput]),
    el('div', { class: 'field' }, [el('label', {}, 'Вылет до'), departToInput]),
  ]);

  const header = el('div', { class: 'section-header' }, [
    el('h1', {}, 'Заявки'),
    el('a', { href: '/applications/new', class: 'btn btn-primary' }, 'Добавить'),
  ]);

  container.replaceChildren(el('div', { class: 'page' }, [header, toolbar, dataTable.element]));
}
