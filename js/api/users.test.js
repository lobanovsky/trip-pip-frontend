import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { update } from './users.js';

describe('users API', () => {
  test('updates only the display name', async () => {
    const original = globalThis.fetch;
    let captured;
    globalThis.fetch = async (url, options) => {
      captured = { url, options };
      return new Response(JSON.stringify({ id: 'user/1', fullName: 'Новое имя' }), { status: 200 });
    };

    try {
      await update('user/1', { fullName: 'Новое имя', email: 'ignored@example.test' });
    } finally {
      globalThis.fetch = original;
    }

    assert.equal(captured.url, '/api/users/user%2F1');
    assert.equal(captured.options.method, 'PATCH');
    assert.deepEqual(JSON.parse(captured.options.body), { fullName: 'Новое имя' });
  });
});
