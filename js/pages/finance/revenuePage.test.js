import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { validateRevenueRange } from './revenuePage.js';

describe('revenue report range', () => {
  test('accepts a normal range', () => {
    assert.equal(validateRevenueRange('2026-01-01', '2026-12-31'), null);
  });

  test('rejects reversed and overly long ranges', () => {
    assert.match(validateRevenueRange('2026-02-01', '2026-01-01'), /раньше/);
    assert.match(validateRevenueRange('2020-01-01', '2026-01-02'), /пяти лет/);
  });
});
