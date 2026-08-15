import { createForm } from '../../ui/form.js';
import { dateField, numberField, selectField, textareaField } from '../../lib/fields.js';
import { localISODate, paymentMethodLabel, transactionKindLabel } from '../../lib/finance.js';
import * as payersApi from '../../api/payers.js';
import * as tourOperatorsApi from '../../api/tourOperators.js';
import { payerLabel } from '../finance/entityLabels.js';

export function transactionFieldsFactory(references) {
  return (values) => {
    const fields = [
      selectField(
        'kind',
        'Вид операции',
        (references.transactionKinds || []).map((value) => ({ value, label: transactionKindLabel(value) })),
        { required: true },
      ),
      numberField('amount', 'Сумма, ₽', { required: true, min: '0.01', step: '0.01' }),
    ];

    if (values.kind === 'receipt' || values.kind === 'refund') {
      fields.push({
        type: 'search-select',
        name: 'payerId',
        label: 'Плательщик',
        required: true,
        initialLabelKey: 'payerLabel',
        placeholder: 'Найдите плательщика…',
        search: (q) => payersApi.list({ q, limit: 10 }).then((result) => result.items.map((item) => ({ id: item.id, label: payerLabel(item) }))),
      });
    } else {
      fields.push({
        type: 'search-select',
        name: 'tourOperatorId',
        label: 'Туроператор',
        required: true,
        initialLabelKey: 'tourOperatorLabel',
        placeholder: 'Найдите туроператора…',
        search: (q) => tourOperatorsApi.list({ q, limit: 10 }).then((result) => result.items.map((item) => ({ id: item.id, label: item.name }))),
      });
    }

    fields.push(
      selectField(
        'paymentMethod',
        'Способ оплаты',
        (references.paymentMethods || []).map((value) => ({ value, label: paymentMethodLabel(value) })),
        { required: true },
      ),
    );
    if (values.paymentMethod === 'card_acquiring') {
      fields.push(numberField('feeAmount', 'Комиссия эквайринга, ₽', { min: '0', step: '0.01' }));
    }
    fields.push(dateField('occurredAt', 'Дата операции', { required: true }), textareaField('note', 'Заметка', { maxLength: 2000 }));
    return fields;
  };
}

export function transactionInput(values) {
  return {
    kind: values.kind,
    amount: String(values.amount).trim(),
    payerId: values.kind === 'receipt' || values.kind === 'refund' ? values.payerId || null : null,
    tourOperatorId: values.kind === 'operator_transfer' || values.kind === 'bonus_income' ? values.tourOperatorId || null : null,
    paymentMethod: values.paymentMethod,
    feeAmount: values.paymentMethod === 'card_acquiring' && values.feeAmount !== '' ? String(values.feeAmount).trim() : null,
    occurredAt: values.occurredAt,
    note: values.note?.trim() || null,
  };
}

export function validateTransactionAmounts(values) {
  const errors = {};
  const amount = Number(values.amount);
  if (!Number.isFinite(amount) || amount <= 0) errors.amount = 'Сумма должна быть положительной';
  if (values.paymentMethod === 'card_acquiring' && values.feeAmount !== '' && values.feeAmount !== null) {
    const fee = Number(values.feeAmount);
    if (!Number.isFinite(fee) || fee < 0) errors.feeAmount = 'Комиссия не может быть отрицательной';
    else if (Number.isFinite(amount) && fee > amount) errors.feeAmount = 'Комиссия не может превышать сумму операции';
  }
  return errors;
}

export function createTransactionForm({ references, payer, tourOperator, onSubmit, onCancel }) {
  const fields = transactionFieldsFactory(references);
  const initialValues = {
    kind: 'receipt',
    amount: '',
    payerId: payer?.id || null,
    payerLabel: payerLabel(payer) || '',
    tourOperatorId: tourOperator?.id || null,
    tourOperatorLabel: tourOperator?.name || '',
    paymentMethod: 'bank_transfer',
    feeAmount: '',
    occurredAt: localISODate(),
    note: '',
  };

  let form;
  form = createForm({
    fields,
    initialValues,
    watch: ['kind', 'paymentMethod'],
    submitLabel: 'Добавить операцию',
    onCancel,
    onSubmit: async (values) => {
      const errors = validateTransactionAmounts(values);
      if (Object.keys(errors).length > 0) {
        form.setFieldErrors(errors);
        return;
      }
      await onSubmit(transactionInput(values), form);
    },
  });
  return form;
}
