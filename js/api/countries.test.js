import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { list } from './countries.js';

describe('countries API', () => {
  test('loads the country reference', async () => {
    const original = globalThis.fetch;
    let captured;
    globalThis.fetch = async (url, options) => {
      captured = { url, options };
      return new Response(JSON.stringify({ items: [] }), { status: 200 });
    };

    try {
      await list();
    } finally {
      globalThis.fetch = original;
    }

    assert.equal(captured.url, '/api/countries');
    assert.equal(captured.options.method, 'GET');
  });
});
