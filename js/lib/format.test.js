import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { formatDate, formatMoney, formatPhone, daysUntil } from './format.js';

describe('formatDate', () => {
  test('converts YYYY-MM-DD to DD.MM.YYYY', () => {
    assert.equal(formatDate('2026-08-13'), '13.08.2026');
  });

  test('returns empty string for falsy input', () => {
    assert.equal(formatDate(''), '');
    assert.equal(formatDate(null), '');
  });

  test('returns raw value for unrecognized format', () => {
    assert.equal(formatDate('not-a-date'), 'not-a-date');
  });
});

describe('formatMoney', () => {
  test('formats a number with currency', () => {
    const result = formatMoney(125000, 'RUB');
    assert.match(result, /125[\s ]?000/);
  });

  test('returns empty string for null/undefined/empty', () => {
    assert.equal(formatMoney(null), '');
    assert.equal(formatMoney(undefined), '');
    assert.equal(formatMoney(''), '');
  });

  test('falls back to raw number for invalid currency code', () => {
    assert.equal(formatMoney(100, 'not-a-currency'), '100 not-a-currency');
  });
});

describe('formatPhone', () => {
  test('formats an 11-digit Russian phone number', () => {
    assert.equal(formatPhone('+7 916 123 45 67'), '+7 (916) 123-45-67');
    assert.equal(formatPhone('89161234567'), '+7 (916) 123-45-67');
  });

  test('returns raw value for non-standard lengths', () => {
    assert.equal(formatPhone('12345'), '12345');
  });

  test('returns empty string for falsy input', () => {
    assert.equal(formatPhone(''), '');
  });
});

describe('daysUntil', () => {
  test('computes positive days for a future date', () => {
    const today = new Date(2026, 0, 1);
    assert.equal(daysUntil('2026-01-11', today), 10);
  });

  test('computes negative days for a past (overdue) date', () => {
    const today = new Date(2026, 0, 11);
    assert.equal(daysUntil('2026-01-01', today), -10);
  });

  test('returns 0 for today', () => {
    const today = new Date(2026, 0, 1);
    assert.equal(daysUntil('2026-01-01', today), 0);
  });

  test('returns null for missing date', () => {
    assert.equal(daysUntil(''), null);
    assert.equal(daysUntil(null), null);
  });
});
