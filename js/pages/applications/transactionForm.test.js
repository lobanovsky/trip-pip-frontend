import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { transactionFieldsFactory, transactionInput, validateTransactionAmounts } from './transactionForm.js';

const references = {
  transactionKinds: ['receipt', 'operator_transfer', 'refund', 'bonus_income'],
  paymentMethods: ['cash', 'bank_transfer', 'card_acquiring'],
};

describe('transaction form', () => {
  test('switches counterparty and acquiring fee fields', () => {
    const fields = transactionFieldsFactory(references);
    assert.ok(fields({ kind: 'receipt', paymentMethod: 'cash' }).some((field) => field.name === 'payerId'));
    assert.ok(fields({ kind: 'operator_transfer', paymentMethod: 'cash' }).some((field) => field.name === 'tourOperatorId'));
    assert.ok(fields({ kind: 'receipt', paymentMethod: 'card_acquiring' }).some((field) => field.name === 'feeAmount'));
  });

  test('removes irrelevant references from the payload', () => {
    const input = transactionInput({
      kind: 'operator_transfer', amount: '100.00', payerId: 'payer', tourOperatorId: 'operator',
      paymentMethod: 'bank_transfer', feeAmount: '10', occurredAt: '2026-08-15', note: '',
    });
    assert.equal(input.payerId, null);
    assert.equal(input.tourOperatorId, 'operator');
    assert.equal(input.feeAmount, null);
  });

  test('rejects invalid amount and excessive acquiring fee', () => {
    assert.deepEqual(validateTransactionAmounts({ amount: '0', paymentMethod: 'cash' }), { amount: 'Сумма должна быть положительной' });
    assert.deepEqual(validateTransactionAmounts({ amount: '100', paymentMethod: 'card_acquiring', feeAmount: '101' }), {
      feeAmount: 'Комиссия не может превышать сумму операции',
    });
  });
});
