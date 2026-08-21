import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { get } from './agency.js';

describe('agency API', () => {
  test('loads the current agency', async () => {
    const original = globalThis.fetch;
    let captured;
    globalThis.fetch = async (url, options) => {
      captured = { url, options };
      return new Response(JSON.stringify({ id: 'agency-1', name: 'Тур и мир' }), { status: 200 });
    };

    try {
      await get();
    } finally {
      globalThis.fetch = original;
    }

    assert.equal(captured.url, '/api/agency');
    assert.equal(captured.options.method, 'GET');
  });
});
