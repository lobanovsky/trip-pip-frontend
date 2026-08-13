import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { isRequired, isValidEmail, hasMinLength, isValidDate, validateFieldDef } from './validate.js';

describe('isRequired', () => {
  test('rejects empty/whitespace strings, null, undefined', () => {
    assert.equal(isRequired(''), false);
    assert.equal(isRequired('   '), false);
    assert.equal(isRequired(null), false);
    assert.equal(isRequired(undefined), false);
  });

  test('accepts non-empty strings and other truthy-ish values', () => {
    assert.equal(isRequired('a'), true);
    assert.equal(isRequired(0), true);
    assert.equal(isRequired(false), true);
  });
});

describe('isValidEmail', () => {
  test('accepts a plausible email', () => {
    assert.equal(isValidEmail('a@example.com'), true);
  });

  test('rejects missing @ or domain', () => {
    assert.equal(isValidEmail('not-an-email'), false);
    assert.equal(isValidEmail('a@b'), false);
  });
});

describe('hasMinLength / isValidDate', () => {
  test('hasMinLength respects the threshold', () => {
    assert.equal(hasMinLength('123456789012', 12), true);
    assert.equal(hasMinLength('12345', 12), false);
  });

  test('isValidDate matches YYYY-MM-DD', () => {
    assert.equal(isValidDate('2026-08-13'), true);
    assert.equal(isValidDate('13.08.2026'), false);
  });
});

describe('validateFieldDef', () => {
  test('flags a missing required field', () => {
    assert.equal(validateFieldDef({ required: true }, ''), 'Обязательное поле');
  });

  test('skips other checks when the optional field is empty', () => {
    assert.equal(validateFieldDef({ type: 'email' }, ''), null);
  });

  test('validates email format', () => {
    assert.equal(validateFieldDef({ type: 'email' }, 'nope'), 'Некорректный email');
    assert.equal(validateFieldDef({ type: 'email' }, 'a@b.com'), null);
  });

  test('validates minLength', () => {
    assert.equal(validateFieldDef({ minLength: 12 }, 'short'), 'Минимум 12 символов');
  });

  test('a required checkbox is never flagged as missing', () => {
    assert.equal(validateFieldDef({ type: 'checkbox', required: true }, false), null);
  });
});
