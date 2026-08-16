import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { barPercent, formatRate, revenueTotals } from './analytics.js';

describe('analytics helpers', () => {
  test('formats ratios and missing metrics', () => {
    assert.match(formatRate(0.375), /37,5\s?%/);
    assert.equal(formatRate(null), 'Недостаточно данных');
  });

  test('normalizes bar widths', () => {
    assert.equal(barPercent(5, 10), 50);
    assert.equal(barPercent(20, 10), 100);
    assert.equal(barPercent(1, 0), 0);
  });

  test('sums revenue using money strings', () => {
    const totals = revenueTotals([
      { receipts: '0.10', refunds: '0', transferred: '0', bonusIncome: '1.00', commission: '2.00', agencyIncome: '3.00' },
      { receipts: '0.20', refunds: '0', transferred: '0', bonusIncome: '2.00', commission: '3.00', agencyIncome: '5.00' },
    ]);
    assert.equal(totals.receipts, '0.30');
    assert.equal(totals.agencyIncome, '8.00');
  });
});
