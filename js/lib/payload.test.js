import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { sanitizeForApi } from './payload.js';

describe('sanitizeForApi', () => {
  test('converts empty strings to null', () => {
    const defs = [{ name: 'name', type: 'text' }, { name: 'note', type: 'textarea' }];
    const result = sanitizeForApi(defs, { name: 'Ivan', note: '' });
    assert.deepEqual(result, { name: 'Ivan', note: null });
  });

  test('coerces number fields, nulling empty ones', () => {
    const defs = [{ name: 'sortOrder', type: 'number' }, { name: 'adults', type: 'number' }];
    const result = sanitizeForApi(defs, { sortOrder: '100', adults: '' });
    assert.deepEqual(result, { sortOrder: 100, adults: null });
  });

  test('supports a fields function of current values', () => {
    const fieldsFn = (values) => [{ name: 'kind', type: 'select' }, ...(values.kind === 'company' ? [{ name: 'inn', type: 'text' }] : [])];
    const result = sanitizeForApi(fieldsFn, { kind: 'company', inn: '' });
    assert.deepEqual(result, { kind: 'company', inn: null });
  });

  test('leaves keys with no matching field def as plain empty->null, non-number as-is', () => {
    const result = sanitizeForApi([], { foo: 'bar', empty: '' });
    assert.deepEqual(result, { foo: 'bar', empty: null });
  });
});
