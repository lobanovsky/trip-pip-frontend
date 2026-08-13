import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { computePageInfo, nextOffset, prevOffset } from './tableLogic.js';

describe('computePageInfo', () => {
  test('first page of a multi-page result', () => {
    const info = computePageInfo({ total: 57, limit: 25, offset: 0 });
    assert.deepEqual(info, { currentPage: 1, pageCount: 3, hasPrev: false, hasNext: true });
  });

  test('last page has no next', () => {
    const info = computePageInfo({ total: 57, limit: 25, offset: 50 });
    assert.equal(info.currentPage, 3);
    assert.equal(info.hasNext, false);
    assert.equal(info.hasPrev, true);
  });

  test('empty result is a single page with no nav', () => {
    const info = computePageInfo({ total: 0, limit: 25, offset: 0 });
    assert.deepEqual(info, { currentPage: 1, pageCount: 1, hasPrev: false, hasNext: false });
  });

  test('guards against a zero limit', () => {
    const info = computePageInfo({ total: 10, limit: 0, offset: 0 });
    assert.equal(info.pageCount, 10);
  });
});

describe('nextOffset / prevOffset', () => {
  test('nextOffset advances by limit', () => {
    assert.equal(nextOffset(0, 25), 25);
  });

  test('prevOffset never goes below zero', () => {
    assert.equal(prevOffset(10, 25), 0);
    assert.equal(prevOffset(50, 25), 25);
  });
});
