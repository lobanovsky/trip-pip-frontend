import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { ACTIVE_APPLICATION_FILTERS, RECENT_APPLICATION_FILTERS, yearlyAgencyIncome } from './overviewLogic.js';

describe('overview data', () => {
  test('counts every unfinished and non-cancelled application status', () => {
    assert.deepEqual(ACTIVE_APPLICATION_FILTERS, {
      status: 'inquiry,selection,approval,booked,preparation',
      limit: 1,
      offset: 0,
    });
  });

  test('requests five most recently created applications', () => {
    assert.deepEqual(RECENT_APPLICATION_FILTERS, { sort: '-createdAt', limit: 5, offset: 0 });
  });

  test('sums yearly income without floating point errors', () => {
    assert.equal(yearlyAgencyIncome([{ agencyIncome: '10.10' }, { agencyIncome: '20.20' }]), '30.30');
    assert.equal(yearlyAgencyIncome([]), '0.00');
    assert.equal(yearlyAgencyIncome(), '0.00');
  });
});
