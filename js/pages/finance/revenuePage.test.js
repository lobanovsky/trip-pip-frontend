import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { validateReportRange } from '../../lib/reportRange.js';

describe('revenue report range', () => {
  test('accepts a normal range', () => {
    assert.equal(validateReportRange('2026-01-01', '2026-12-31'), null);
  });

  test('rejects reversed and overly long ranges', () => {
    assert.match(validateReportRange('2026-02-01', '2026-01-01'), /раньше/);
    assert.match(validateReportRange('2020-01-01', '2026-01-02'), /пяти лет/);
  });
});
