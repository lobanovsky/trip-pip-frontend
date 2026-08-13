import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { createRouter } from './router.js';

const fakeContainer = { replaceChildren() {} };

function makeRouter(patterns) {
  const routes = patterns.map((pattern) => ({ pattern, mount: () => {} }));
  return createRouter(routes, fakeContainer);
}

describe('router matching', () => {
  test('matches a static path', () => {
    const router = makeRouter(['/', '/tourists']);
    const result = router.match('/tourists');
    assert.equal(result.route.pattern, '/tourists');
    assert.deepEqual(result.params, {});
  });

  test('extracts named params', () => {
    const router = makeRouter(['/tourists/:id', '/tourists/:id/edit']);
    const result = router.match('/tourists/abc-123/edit');
    assert.equal(result.route.pattern, '/tourists/:id/edit');
    assert.deepEqual(result.params, { id: 'abc-123' });
  });

  test('decodes URL-encoded params', () => {
    const router = makeRouter(['/applications/:id']);
    const result = router.match('/applications/a%20b');
    assert.deepEqual(result.params, { id: 'a b' });
  });

  test('returns null for unmatched path', () => {
    const router = makeRouter(['/tourists']);
    assert.equal(router.match('/nope'), null);
  });

  test('prefers the first matching route in declaration order', () => {
    const router = makeRouter(['/applications/:id/edit', '/applications/:id']);
    const result = router.match('/applications/1/edit');
    assert.equal(result.route.pattern, '/applications/:id/edit');
  });

  test('matches root path exactly', () => {
    const router = makeRouter(['/', '/tourists']);
    assert.equal(router.match('/tourists/extra'), null);
  });
});
