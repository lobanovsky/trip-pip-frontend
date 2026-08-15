import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { createTransaction, getApplicationFinance, getRevenueReport, listTransactions, voidTransaction } from './finance.js';

async function captureRequest(run, responseBody = {}) {
  const original = globalThis.fetch;
  let captured;
  globalThis.fetch = async (url, options) => {
    captured = { url, options };
    return new Response(JSON.stringify(responseBody), { status: 200 });
  };
  try {
    await run();
    return captured;
  } finally {
    globalThis.fetch = original;
  }
}

describe('finance API', () => {
  test('creates and voids an application transaction', async () => {
    const input = { kind: 'receipt', amount: '100.00' };
    const created = await captureRequest(() => createTransaction('app-1', input));
    assert.equal(created.url, '/api/applications/app-1/transactions');
    assert.equal(created.options.method, 'POST');
    assert.deepEqual(JSON.parse(created.options.body), input);

    const voided = await captureRequest(() => voidTransaction('app-1', 'tx-1'), null);
    assert.equal(voided.url, '/api/applications/app-1/transactions/tx-1');
    assert.equal(voided.options.method, 'DELETE');
  });

  test('builds list and report query strings', async () => {
    const listed = await captureRequest(() => listTransactions({ kind: 'refund', limit: 25, offset: 0 }));
    assert.equal(listed.url, '/api/transactions?kind=refund&limit=25&offset=0');

    const report = await captureRequest(() => getRevenueReport({ unit: 'quarter', from: '2026-01-01', to: '2026-12-31' }));
    assert.equal(report.url, '/api/reports/revenue?unit=quarter&from=2026-01-01&to=2026-12-31');
  });

  test('loads application finance', async () => {
    const request = await captureRequest(() => getApplicationFinance('app-1'));
    assert.equal(request.url, '/api/applications/app-1/finance');
  });
});
