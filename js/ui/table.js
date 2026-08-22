import { el } from '../lib/dom.js';
import { computePageInfo, nextOffset, prevOffset } from './tableLogic.js';

// columns: [{key, label, headerClass?, render?(row) -> Node|string}]
// fetchPage({limit, offset, ...filters}) -> Promise<{items, total, limit, offset}>
export function createDataTable({
  columns,
  fetchPage,
  initialFilters = {},
  limit = 25,
  rowActions,
  emptyMessage = 'Ничего не найдено',
  getRowKey = (row) => row.id,
}) {
  let filters = { ...initialFilters };
  let offset = 0;
  let requestToken = 0;

  const thead = el(
    'thead',
    {},
    el('tr', {}, [...columns.map((col) => el('th', { class: col.headerClass }, col.label)), rowActions ? el('th', { class: 'col-actions' }) : null]),
  );
  const tbody = el('tbody');
  const table = el('table', { class: 'data-table' }, [thead, tbody]);
  const status = el('div', { class: 'table-status' });
  const pager = el('div', { class: 'table-pager' });
  const root = el('div', { class: 'data-table-wrap' }, [status, table, pager]);

  status.hidden = true;
  table.hidden = true;

  function setFilters(patch) {
    filters = { ...filters, ...patch };
    offset = 0;
    load();
  }

  async function load() {
    const token = ++requestToken;
    status.hidden = false;
    status.className = 'table-status';
    status.textContent = 'Загрузка…';

    try {
      const result = await fetchPage({ ...filters, limit, offset });
      if (token !== requestToken) return;
      render(result);
    } catch (err) {
      if (token !== requestToken) return;
      table.hidden = true;
      pager.replaceChildren();
      status.hidden = false;
      status.className = 'table-status table-status-error';
      status.textContent = (err && err.message) || 'Не удалось загрузить данные';
    }
  }

  function render(result) {
    const items = result.items || [];

    if (items.length === 0) {
      table.hidden = true;
      status.hidden = false;
      status.className = 'table-status';
      status.textContent = emptyMessage;
      pager.replaceChildren();
      return;
    }

    status.hidden = true;
    table.hidden = false;

    tbody.replaceChildren(
      ...items.map((row) =>
        el('tr', { 'data-row-key': String(getRowKey(row)) }, [
          ...columns.map((col) => el('td', {}, col.render ? col.render(row) : row[col.key])),
          rowActions ? el('td', { class: 'col-actions' }, rowActions(row)) : null,
        ]),
      ),
    );

    renderPager(result);
  }

  function renderPager(result) {
    const info = computePageInfo(result);
    const prevButton = el(
      'button',
      {
        type: 'button',
        class: 'btn btn-ghost',
        disabled: !info.hasPrev,
        onclick: () => {
          offset = prevOffset(offset, limit);
          load();
        },
      },
      'Назад',
    );
    const nextButton = el(
      'button',
      {
        type: 'button',
        class: 'btn btn-ghost',
        disabled: !info.hasNext,
        onclick: () => {
          offset = nextOffset(offset, limit);
          load();
        },
      },
      'Вперёд',
    );
    pager.replaceChildren(
      prevButton,
      el('span', { class: 'table-pager-info' }, `Стр. ${info.currentPage} из ${info.pageCount} · всего ${result.total}`),
      nextButton,
    );
  }

  load();

  return { element: root, setFilters, refresh: load };
}
