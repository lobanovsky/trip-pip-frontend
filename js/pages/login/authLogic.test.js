import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  authenticatedLandingPath,
  isPublicAuthPath,
  registrationInput,
  registrationPasswordError,
  verificationToken,
} from './authLogic.js';
import { REGISTRATION_FIELDS } from './registerPage.js';

describe('public auth routing', () => {
  test('recognizes public pages and sends them home after authentication', () => {
    assert.equal(isPublicAuthPath('/register'), true);
    assert.equal(isPublicAuthPath('/applications'), false);
    assert.equal(authenticatedLandingPath('/verify-email'), '/');
    assert.equal(authenticatedLandingPath('/applications/42'), '/applications/42');
  });

  test('extracts and trims a verification token', () => {
    assert.equal(verificationToken({ token: ' token-123 ' }), 'token-123');
    assert.equal(verificationToken({}), '');
  });
});

describe('registration input', () => {
  test('requires a valid email and passwords of at least 12 characters', () => {
    const byName = new Map(REGISTRATION_FIELDS.map((field) => [field.name, field]));

    assert.equal(byName.get('agencyName').maxLength, 200);
    assert.equal(byName.get('email').type, 'email');
    assert.equal(byName.get('email').required, true);
    assert.equal(byName.get('password').minLength, 12);
    assert.equal(byName.get('passwordConfirmation').minLength, 12);
  });

  test('requires matching passwords', () => {
    assert.equal(registrationPasswordError('123456789012', 'different'), 'Пароли не совпадают');
    assert.equal(registrationPasswordError('123456789012', '123456789012'), null);
  });

  test('normalizes public API input and omits password confirmation', () => {
    assert.deepEqual(
      registrationInput({
        agencyName: '  Тур и мир ',
        fullName: '  Анна Иванова ',
        email: ' Owner@Example.Test ',
        password: '123456789012',
        passwordConfirmation: '123456789012',
      }),
      {
        agencyName: 'Тур и мир',
        fullName: 'Анна Иванова',
        email: 'owner@example.test',
        password: '123456789012',
      },
    );
  });
});
