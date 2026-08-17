import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { APPLICATION_FORM_SECTIONS, applicationFieldsFactory } from './applicationFields.js';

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
    assert.equal(byName.get('priceTotal'), 'details');
    assert.equal(byName.get('customerTouristId'), 'participants');
  });
});
