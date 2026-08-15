import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  centsToMoney,
  formatRevenuePeriod,
  moneyToCents,
  paymentStatusLabel,
  sumMoney,
  transactionDirection,
} from './finance.js';

describe('financial formatting', () => {
  test('converts money strings without floating point arithmetic', () => {
    assert.equal(moneyToCents('10.05'), 1005);
    assert.equal(centsToMoney(-1005), '-10.05');
    assert.equal(sumMoney(['0.10', '0.20', '12.34']), '12.64');
  });

  test('labels report periods', () => {
    assert.equal(formatRevenuePeriod('2026-04-01', 'quarter'), '2 квартал 2026');
    assert.equal(formatRevenuePeriod('2026-01-01', 'year'), '2026');
    assert.match(formatRevenuePeriod('2026-08-01', 'month'), /август 2026/);
  });

  test('defines transaction directions and missing-price status', () => {
    assert.equal(transactionDirection('receipt'), 1);
    assert.equal(transactionDirection('refund'), -1);
    assert.equal(paymentStatusLabel(''), 'Стоимость не указана');
  });
});
