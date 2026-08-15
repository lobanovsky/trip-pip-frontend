import { el } from '../../lib/dom.js';
import { formatDate, formatMoney } from '../../lib/format.js';
import {
  formatTransactionAmount,
  paymentMethodLabel,
  paymentStatusLabel,
  transactionDirection,
  transactionKindLabel,
} from '../../lib/finance.js';
import * as financeApi from '../../api/finance.js';
import { ApiError } from '../../api/client.js';
import { applyFormApiError } from '../../lib/apiErrors.js';
import { openModal } from '../../ui/modal.js';
import { confirmDialog } from '../../ui/confirmDialog.js';
import { toast } from '../../ui/toast.js';
import { createFinanceLabelResolver, enrichTransactions } from '../finance/entityLabels.js';
import { createTransactionForm } from './transactionForm.js';

function metric(label, value) {
  return el('div', { class: 'finance-metric' }, [el('span', { class: 'finance-metric-label' }, label), el('strong', {}, value || '—')]);
}

function renderBalance(balance) {
  return el('div', { class: 'finance-summary' }, [
    metric('Статус оплаты', paymentStatusLabel(balance.paymentStatus)),
    metric('Стоимость', formatMoney(balance.priceTotal, 'RUB')),
    metric('Получено', formatMoney(balance.received, 'RUB')),
    metric('Возвращено', formatMoney(balance.refunded, 'RUB')),
    metric('Чистое поступление', formatMoney(balance.netReceived, 'RUB')),
    metric('Перечислено туроператору', formatMoney(balance.transferred, 'RUB')),
    metric('Комиссия агентства', formatMoney(balance.commission, 'RUB')),
    metric('Дополнительная выгода', formatMoney(balance.bonusIncome, 'RUB')),
    metric('Комиссии эквайринга', formatMoney(balance.acquiringFees, 'RUB')),
    metric('Доход агентства', formatMoney(balance.agencyIncome, 'RUB')),
  ]);
}

function renderTransactionsTable(transactions, onVoid) {
  if (transactions.length === 0) return el('p', { class: 'placeholder-page' }, 'Финансовых операций пока нет');

  const head = el('thead', {}, el('tr', {}, [
    el('th', {}, 'Дата'),
    el('th', {}, 'Операция'),
    el('th', {}, 'Контрагент'),
    el('th', {}, 'Способ'),
    el('th', {}, 'Сумма'),
    el('th', {}, 'Эквайринг'),
    el('th', {}, 'Заметка'),
    el('th', { class: 'col-actions' }),
  ]));
  const body = el(
    'tbody',
    {},
    transactions.map((transaction) =>
      el('tr', {}, [
        el('td', {}, formatDate(transaction.occurredAt)),
        el('td', {}, transactionKindLabel(transaction.kind)),
        el('td', {}, transaction.counterpartyLabel),
        el('td', {}, paymentMethodLabel(transaction.paymentMethod)),
        el(
          'td',
          { class: transactionDirection(transaction.kind) > 0 ? 'money-positive' : 'money-negative' },
          formatTransactionAmount(transaction),
        ),
        el('td', {}, formatMoney(transaction.feeAmount, 'RUB') || '—'),
        el('td', {}, transaction.note || '—'),
        el('td', { class: 'col-actions' }, el('button', { type: 'button', class: 'btn btn-ghost', onclick: () => onVoid(transaction) }, 'Аннулировать')),
      ]),
    ),
  );
  return el('div', { class: 'data-table-wrap finance-transactions-table' }, el('table', { class: 'data-table' }, [head, body]));
}

export function renderApplicationFinancePanel({ application, payer, tourOperator, references, onChanged }) {
  const content = el('div', {}, el('p', { class: 'placeholder-page' }, 'Загрузка финансов…'));
  const addButton = el('button', { type: 'button', class: 'btn btn-primary', onclick: openCreateModal }, 'Добавить операцию');
  const heading = el('div', { class: 'finance-section-header' }, [el('h2', {}, 'Финансы'), addButton]);
  const section = el('section', { class: 'application-finance' }, [heading, content]);

  if (application.currency !== 'RUB') {
    addButton.disabled = true;
    content.replaceChildren(el('p', { class: 'form-error' }, 'Добавление операций поддерживается только для заявок в рублях.'));
  }

  async function load() {
    try {
      const [balance, transactionResult] = await Promise.all([
        financeApi.getApplicationFinance(application.id),
        financeApi.listApplicationTransactions(application.id),
      ]);
      const resolver = createFinanceLabelResolver({ applications: [application], payers: [payer], tourOperators: [tourOperator] });
      const transactions = await enrichTransactions(transactionResult.items || [], resolver);
      const currencyNotice = application.currency !== 'RUB'
        ? el('p', { class: 'finance-notice' }, 'Новые операции можно добавлять только к заявкам в рублях.')
        : null;
      content.replaceChildren(...[currencyNotice, renderBalance(balance), el('h3', {}, 'Операции'), renderTransactionsTable(transactions, handleVoid)].filter(Boolean));
    } catch (err) {
      content.replaceChildren(el('p', { class: 'table-status table-status-error' }, (err instanceof ApiError && err.message) || 'Не удалось загрузить финансовые данные'));
    }
  }

  function openCreateModal() {
    if (application.currency !== 'RUB') return;
    let modal;
    const form = createTransactionForm({
      references,
      payer,
      tourOperator,
      onCancel: () => modal.close(),
      onSubmit: async (input, currentForm) => {
        try {
          await financeApi.createTransaction(application.id, input);
          toast.success('Финансовая операция добавлена');
          modal.close();
          onChanged();
        } catch (err) {
          applyFormApiError(currentForm, err, 'Не удалось добавить операцию');
        }
      },
    });
    modal = openModal({ title: 'Новая финансовая операция', content: form.element });
  }

  async function handleVoid(transaction) {
    const confirmed = await confirmDialog({
      title: 'Аннулировать операцию?',
      message: 'Операция исчезнет из расчётов. Если поступление закрыло платёжный дедлайн, дедлайн автоматически не откроется.',
      confirmLabel: 'Аннулировать',
      danger: true,
    });
    if (!confirmed) return;
    try {
      await financeApi.voidTransaction(application.id, transaction.id);
      toast.success('Операция аннулирована');
      onChanged();
    } catch (err) {
      toast.error((err instanceof ApiError && err.message) || 'Не удалось аннулировать операцию');
    }
  }

  load();
  return section;
}
