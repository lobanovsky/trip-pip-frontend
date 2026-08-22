import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  APPLICATION_FORM_SECTIONS,
  applicationFieldsFactory,
  applicationToFormValues,
  countryOptionsForApplication,
  emptyApplicationFormValues,
  normalizeApplicationInput,
} from './applicationFields.js';

describe('application form sections', () => {
  test('assigns every field to a declared section', () => {
    const fields = applicationFieldsFactory({ channelOptions: [], managerOptions: [] });
    const sectionIds = new Set(APPLICATION_FORM_SECTIONS.map((section) => section.id));

    assert.equal(fields.every((field) => sectionIds.has(field.section)), true);
  });

  test('keeps trip and financial fields in separate sections', () => {
    const fields = applicationFieldsFactory({ channelOptions: [], managerOptions: [] });
    const byName = new Map(fields.map((field) => [field.name, field.section]));

    assert.equal(byName.get('tourOperatorId'), 'trip');
    assert.equal(byName.get('tourOperatorReference'), 'trip');
    assert.equal(byName.get('priceTotal'), 'details');
    assert.equal(byName.get('customerTouristId'), 'participants');
  });

  test('places the tour operator reference after the operator and limits its length', () => {
    const fields = applicationFieldsFactory({ channelOptions: [], managerOptions: [] });
    const operatorIndex = fields.findIndex((field) => field.name === 'tourOperatorId');
    const referenceIndex = fields.findIndex((field) => field.name === 'tourOperatorReference');

    assert.equal(referenceIndex, operatorIndex + 1);
    assert.equal(fields[referenceIndex].maxLength, 100);
    assert.equal(emptyApplicationFormValues.tourOperatorReference, '');
  });

  test('maps the tour operator reference to form values', async () => {
    const baseApplication = {
      customerTouristId: 'customer-1',
      payerId: null,
      tourOperatorId: null,
      tourists: [],
    };

    const withReference = await applicationToFormValues({ ...baseApplication, tourOperatorReference: 'TO-123' });
    const withoutReference = await applicationToFormValues({ ...baseApplication, tourOperatorReference: null });

    assert.equal(withReference.tourOperatorReference, 'TO-123');
    assert.equal(withoutReference.tourOperatorReference, '');
  });

  test('uses countryCode instead of the read-only country name', async () => {
    const fields = applicationFieldsFactory({ countryOptions: [{ value: 'TR', label: 'Турция' }] });
    const values = await applicationToFormValues({ customerTouristId: 'customer-1', country: 'Турция', countryCode: 'TR', tourists: [] });

    assert.equal(fields.some((field) => field.name === 'country'), false);
    assert.equal(fields.find((field) => field.name === 'countryCode').options[1].value, 'TR');
    assert.equal(values.countryCode, 'TR');
    assert.equal('country' in values, false);
  });

  test('shows active countries and preserves the current inactive country', () => {
    const countries = [
      { code: 'TR', name: 'Турция', isActive: true },
      { code: 'EG', name: 'Египет', isActive: false },
    ];

    assert.deepEqual(countryOptionsForApplication(countries), [{ value: 'TR', label: 'Турция' }]);
    assert.deepEqual(countryOptionsForApplication(countries, 'EG'), [
      { value: 'TR', label: 'Турция' },
      { value: 'EG', label: 'Египет (скрыта)' },
    ]);
  });

  test('normalizes city and resort before sending', () => {
    const input = normalizeApplicationInput({ city: '  мОСКВА ', resort: 'КРАСНАЯ ПОЛЯНА', hotel: 'Rixos Premium' });
    assert.deepEqual(input, { city: 'Москва', resort: 'Красная поляна', hotel: 'Rixos Premium' });
    assert.equal(normalizeApplicationInput({ city: '  ', resort: null }).city, null);
  });
});
