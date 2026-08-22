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
import { APPLICATION_LIST_INITIAL_FILTERS, countryFlag, destinationLabel, touristCountLabel } from './applicationListLogic.js';

function renderDestination(row) {
  const flag = countryFlag(row.countryCode);
  const details = [
    row.tourOperatorReference ? `№ ${row.tourOperatorReference}` : '',
    touristCountLabel(row.touristCount),
  ].filter(Boolean);

  return el('div', { class: 'application-destination' }, [
    el('div', { class: 'application-destination-main' }, [
      flag ? el('span', { class: 'application-country-flag', 'aria-hidden': 'true' }, flag) : null,
      destinationLabel(row),
    ]),
    details.length ? el('div', { class: 'application-destination-meta' }, details.join(' · ')) : null,
  ]);
}

function renderMoney(value, { benefit = false } = {}) {
  const numeric = Number(value);
  const modifier = benefit && value !== null && value !== undefined
    ? numeric < 0 ? ' money-negative' : numeric > 0 ? ' money-positive' : ''
    : '';
  return el('span', { class: `application-money${modifier}` }, formatMoney(value, 'RUB') || '—');
}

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
      { key: 'number', label: '№', sort: { asc: 'number', desc: '-number' }, render: (row) => el('a', { href: `/applications/${row.id}` }, row.number) },
      { key: 'status', label: 'Статус', render: (row) => statusBadge(row.status) },
      { key: 'destination', label: 'Направление', render: renderDestination },
      {
        key: 'dates',
        label: 'Даты',
        sort: { asc: 'departDate', desc: '-departDate', initial: 'upcomingDepartDate' },
        render: (row) => `${formatDate(row.departDate) || '—'} – ${formatDate(row.returnDate) || '—'}`,
      },
      { key: 'transferred', label: 'Туроператору', headerClass: 'col-money', render: (row) => renderMoney(row.finance?.transferred) },
      { key: 'netReceived', label: 'От туриста', headerClass: 'col-money', render: (row) => renderMoney(row.finance?.netReceived) },
      { key: 'agencyIncome', label: 'Выгода', headerClass: 'col-money', render: (row) => renderMoney(row.finance?.agencyIncome, { benefit: true }) },
    ],
    fetchPage: (params) => applicationsApi.list(params),
    initialFilters: APPLICATION_LIST_INITIAL_FILTERS,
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
