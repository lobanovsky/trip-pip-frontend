import { afterEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { clearSession, getSession, setSession, updateCurrentUser } from './session.js';

afterEach(() => clearSession());

describe('updateCurrentUser', () => {
  test('replaces only the current user name and preserves the session', () => {
    const session = {
      user: { id: 'user-1', email: 'owner@example.test', fullName: 'Старое имя' },
      agency: { id: 'agency-1', name: 'Агентство' },
    };
    setSession(session);

    assert.equal(updateCurrentUser({ id: 'user-1', fullName: 'Новое имя', email: 'changed@example.test' }), true);
    assert.deepEqual(getSession(), {
      user: { id: 'user-1', email: 'owner@example.test', fullName: 'Новое имя' },
      agency: session.agency,
    });
  });

  test('does not change the session when a colleague is updated', () => {
    const session = {
      user: { id: 'user-1', email: 'owner@example.test', fullName: 'Владелец' },
      agency: { id: 'agency-1', name: 'Агентство' },
    };
    setSession(session);

    assert.equal(updateCurrentUser({ id: 'user-2', fullName: 'Коллега' }), false);
    assert.equal(getSession(), session);
  });
});
