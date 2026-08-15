import { el } from '../../lib/dom.js';
import { formatDate, formatMoney } from '../../lib/format.js';
import { formatTransactionAmount, paymentMethodLabel, transactionDirection, transactionKindLabel } from '../../lib/finance.js';
import * as financeApi from '../../api/finance.js';
import * as applicationsApi from '../../api/applications.js';
import * as payersApi from '../../api/payers.js';
import * as tourOperatorsApi from '../../api/tourOperators.js';
import { getReferences } from '../../api/references.js';
import { ApiError } from '../../api/client.js';
import { createDataTable } from '../../ui/table.js';
import { createSelectField } from '../../ui/tableToolbar.js';
import { createSearchSelect } from '../../ui/searchSelect.js';
import { confirmDialog } from '../../ui/confirmDialog.js';
import { toast } from '../../ui/toast.js';
import { applicationLabel, createFinanceLabelResolver, enrichTransactions, payerLabel } from './entityLabels.js';
import { renderFinanceHeader } from './financeLayout.js';

function searchFilter(label, searchSelect) {
  return el('div', { class: 'field finance-filter-search' }, [el('label', {}, label), searchSelect.element]);
}

export async function transactionsPage(container) {
  const references = await getReferences();
  const resolver = createFinanceLabelResolver();

  const table = createDataTable({
    columns: [
      { key: 'occurredAt', label: 'Дата', render: (row) => formatDate(row.occurredAt) },
      { key: 'kind', label: 'Операция', render: (row) => transactionKindLabel(row.kind) },
      { key: 'application', label: 'Заявка', render: (row) => el('a', { href: `/applications/${row.applicationId}` }, row.applicationLabel) },
      { key: 'counterparty', label: 'Контрагент', render: (row) => row.counterpartyLabel },
      { key: 'paymentMethod', label: 'Способ', render: (row) => paymentMethodLabel(row.paymentMethod) },
      {
        key: 'amount',
        label: 'Сумма',
        render: (row) => el('span', { class: transactionDirection(row.kind) > 0 ? 'money-positive' : 'money-negative' }, formatTransactionAmount(row)),
      },
      { key: 'feeAmount', label: 'Эквайринг', render: (row) => formatMoney(row.feeAmount, 'RUB') || '—' },
      { key: 'note', label: 'Заметка', render: (row) => row.note || '—' },
    ],
    fetchPage: async (filters) => {
      const result = await financeApi.listTransactions(filters);
      return { ...result, items: await enrichTransactions(result.items || [], resolver) };
    },
    rowActions: (row) => el('button', { type: 'button', class: 'btn btn-ghost', onclick: () => handleVoid(row) }, 'Аннулировать'),
    emptyMessage: 'Операции не найдены',
  });

  const kindFilter = createSelectField({
    label: 'Вид операции',
    options: [{ value: '', label: 'Все операции' }, ...(references.transactionKinds || []).map((value) => ({ value, label: transactionKindLabel(value) }))],
    onChange: (kind) => table.setFilters({ kind }),
  });

  const applicationSearch = createSearchSelect({
    placeholder: 'Номер или направление…',
    search: (q) => applicationsApi.list({ q, limit: 10 }).then((result) => result.items.map((item) => ({ id: item.id, label: applicationLabel(item) }))),
    onSelect: (item) => table.setFilters({ applicationId: item?.id || '' }),
  });
  const payerSearch = createSearchSelect({
    placeholder: 'Имя или организация…',
    search: (q) => payersApi.list({ q, limit: 10 }).then((result) => result.items.map((item) => ({ id: item.id, label: payerLabel(item) }))),
    onSelect: (item) => table.setFilters({ payerId: item?.id || '' }),
  });
  const operatorSearch = createSearchSelect({
    placeholder: 'Название туроператора…',
    search: (q) => tourOperatorsApi.list({ q, limit: 10 }).then((result) => result.items.map((item) => ({ id: item.id, label: item.name }))),
    onSelect: (item) => table.setFilters({ tourOperatorId: item?.id || '' }),
  });
  const fromInput = el('input', { type: 'date' });
  const toInput = el('input', { type: 'date' });
  fromInput.addEventListener('change', () => table.setFilters({ occurredFrom: fromInput.value }));
  toInput.addEventListener('change', () => table.setFilters({ occurredTo: toInput.value }));

  const toolbar = el('div', { class: 'table-toolbar finance-toolbar' }, [
    kindFilter,
    searchFilter('Заявка', applicationSearch),
    searchFilter('Плательщик', payerSearch),
    searchFilter('Туроператор', operatorSearch),
    el('div', { class: 'field' }, [el('label', {}, 'Дата от'), fromInput]),
    el('div', { class: 'field' }, [el('label', {}, 'Дата до'), toInput]),
  ]);

  async function handleVoid(transaction) {
    const confirmed = await confirmDialog({
      title: 'Аннулировать операцию?',
      message: 'Операция исчезнет из финансовых расчётов. Закрытый ранее платёжный дедлайн автоматически не откроется.',
      confirmLabel: 'Аннулировать',
      danger: true,
    });
    if (!confirmed) return;
    try {
      await financeApi.voidTransaction(transaction.applicationId, transaction.id);
      toast.success('Операция аннулирована');
      table.refresh();
    } catch (err) {
      toast.error((err instanceof ApiError && err.message) || 'Не удалось аннулировать операцию');
    }
  }

  container.replaceChildren(el('div', { class: 'page finance-page' }, [...renderFinanceHeader('transactions'), toolbar, table.element]));
}
