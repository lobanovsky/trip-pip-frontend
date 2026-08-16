import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  getApplicationsReport,
  getChannelsReport,
  getDirectionsReport,
  getRepeatCustomersReport,
  getTourOperatorsReport,
} from './analytics.js';

async function captureUrl(run) {
  const original = globalThis.fetch;
  let captured;
  globalThis.fetch = async (url) => {
    captured = url;
    return new Response('{}', { status: 200 });
  };
  try {
    await run();
    return captured;
  } finally {
    globalThis.fetch = original;
  }
}

describe('analytics API', () => {
  const range = { from: '2026-01-01', to: '2026-08-16' };
  const top = { ...range, limit: 10 };

  test('requests the applications aggregate', async () => {
    assert.equal(await captureUrl(() => getApplicationsReport(range)), '/api/reports/applications?from=2026-01-01&to=2026-08-16');
  });

  test('requests every top report with its limit', async () => {
    assert.equal(await captureUrl(() => getDirectionsReport(top)), '/api/reports/directions?from=2026-01-01&to=2026-08-16&limit=10');
    assert.equal(await captureUrl(() => getTourOperatorsReport(top)), '/api/reports/tour-operators?from=2026-01-01&to=2026-08-16&limit=10');
    assert.equal(await captureUrl(() => getChannelsReport(top)), '/api/reports/channels?from=2026-01-01&to=2026-08-16&limit=10');
    assert.equal(await captureUrl(() => getRepeatCustomersReport(top)), '/api/reports/repeat-customers?from=2026-01-01&to=2026-08-16&limit=10');
  });
});
