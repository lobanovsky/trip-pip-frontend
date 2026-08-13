import { test, describe, mock } from 'node:test';
import assert from 'node:assert/strict';
import { request, buildQueryString, onUnauthenticated, onGlobalError, ApiError } from './client.js';

function withMockFetch(handler, fn) {
  const original = globalThis.fetch;
  globalThis.fetch = handler;
  return Promise.resolve(fn()).finally(() => {
    globalThis.fetch = original;
  });
}

describe('buildQueryString', () => {
  test('omits undefined/null/empty values', () => {
    assert.equal(buildQueryString({ q: undefined, limit: null, name: '' }), '');
  });

  test('encodes provided values', () => {
    const qs = buildQueryString({ q: 'a b', limit: 25 });
    assert.equal(qs, '?q=a+b&limit=25');
  });

  test('returns empty string for no params', () => {
    assert.equal(buildQueryString(), '');
  });
});

describe('request', () => {
  test('resolves with parsed JSON body on 200', async () => {
    await withMockFetch(
      async () => new Response(JSON.stringify({ message: 'pong' }), { status: 200 }),
      async () => {
        const result = await request('GET', '/ping');
        assert.deepEqual(result, { message: 'pong' });
      },
    );
  });

  test('resolves with null on 204', async () => {
    await withMockFetch(
      async () => new Response(null, { status: 204 }),
      async () => {
        const result = await request('DELETE', '/tourists/1');
        assert.equal(result, null);
      },
    );
  });

  test('throws ApiError with envelope fields on non-2xx', async () => {
    await withMockFetch(
      async () =>
        new Response(
          JSON.stringify({ error: { code: 'validation_failed', message: 'Ошибка валидации', fields: { lastName: 'обязательное поле' }, requestId: 'req-1' } }),
          { status: 422 },
        ),
      async () => {
        await assert.rejects(
          () => request('POST', '/tourists', { body: {} }),
          (err) => {
            assert.ok(err instanceof ApiError);
            assert.equal(err.status, 422);
            assert.equal(err.code, 'validation_failed');
            assert.deepEqual(err.fields, { lastName: 'обязательное поле' });
            assert.equal(err.requestId, 'req-1');
            return true;
          },
        );
      },
    );
  });

  test('invokes unauthenticated hook on 401 unauthenticated', async () => {
    const hook = mock.fn();
    onUnauthenticated(hook);
    await withMockFetch(
      async () => new Response(JSON.stringify({ error: { code: 'unauthenticated', message: 'нет сессии' } }), { status: 401 }),
      async () => {
        await assert.rejects(() => request('GET', '/auth/session'));
        assert.equal(hook.mock.callCount(), 1);
      },
    );
    onUnauthenticated(null);
  });

  test('invokes global error hook on 429 but not on 400', async () => {
    const hook = mock.fn();
    onGlobalError(hook);

    await withMockFetch(
      async () => new Response(JSON.stringify({ error: { code: 'rate_limited', message: 'слишком много попыток' } }), { status: 429 }),
      async () => {
        await assert.rejects(() => request('POST', '/auth/login', { body: {} }));
      },
    );
    assert.equal(hook.mock.callCount(), 1);

    await withMockFetch(
      async () => new Response(JSON.stringify({ error: { code: 'bad_request', message: 'плохой запрос' } }), { status: 400 }),
      async () => {
        await assert.rejects(() => request('POST', '/auth/login', { body: {} }));
      },
    );
    assert.equal(hook.mock.callCount(), 1);

    onGlobalError(null);
  });
});
