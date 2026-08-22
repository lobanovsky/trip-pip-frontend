import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { APPLICATION_LIST_INITIAL_FILTERS, countryFlag, destinationLabel, touristCountLabel } from './applicationListLogic.js';

describe('application list presentation', () => {
  test('requests the upcoming departure order by default', () => {
    assert.deepEqual(APPLICATION_LIST_INITIAL_FILTERS, { sort: 'upcomingDepartDate' });
  });

  test('builds a flag from an ISO country code', () => {
    assert.equal(countryFlag('TR'), '🇹🇷');
    assert.equal(countryFlag('eg'), '🇪🇬');
    assert.equal(countryFlag('TUR'), '');
    assert.equal(countryFlag(null), '');
  });

  test('formats a destination without empty punctuation', () => {
    assert.equal(destinationLabel({ country: 'Турция', city: 'Анталья', resort: 'Белек' }), 'Турция (Анталья, Белек)');
    assert.equal(destinationLabel({ country: 'Египет' }), 'Египет');
    assert.equal(destinationLabel({ city: 'Москва', resort: 'Центр' }), 'Москва, Центр');
    assert.equal(destinationLabel({}), '—');
  });

  test('uses Russian tourist plural forms', () => {
    assert.equal(touristCountLabel(1), '1 турист');
    assert.equal(touristCountLabel(2), '2 туриста');
    assert.equal(touristCountLabel(5), '5 туристов');
    assert.equal(touristCountLabel(11), '11 туристов');
    assert.equal(touristCountLabel(21), '21 турист');
    assert.equal(touristCountLabel(undefined), '');
  });
});
