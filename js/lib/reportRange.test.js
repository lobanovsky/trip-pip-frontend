import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultReportRange, validateReportRange } from './reportRange.js';

describe('report date range', () => {
  test('defaults to the current year through the local date', () => {
    assert.deepEqual(defaultReportRange(new Date(2026, 7, 16)), { from: '2026-01-01', to: '2026-08-16' });
  });

  test('accepts a normal range', () => {
    assert.equal(validateReportRange('2026-01-01', '2026-12-31'), null);
  });

  test('rejects reversed and overly long ranges', () => {
    assert.match(validateReportRange('2026-02-01', '2026-01-01'), /раньше/);
    assert.match(validateReportRange('2020-01-01', '2026-01-02'), /пяти лет/);
  });
});
