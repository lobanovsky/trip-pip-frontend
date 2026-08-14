import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { TOURIST_FORM_SECTIONS, touristFieldsFactory } from './touristFields.js';

describe('tourist form sections', () => {
  test('assigns every field to a declared section', () => {
    const fields = touristFieldsFactory([])({ referrerType: 'none' });
    const sectionIds = new Set(TOURIST_FORM_SECTIONS.map((section) => section.id));

    assert.equal(fields.every((field) => sectionIds.has(field.section)), true);
  });

  test('keeps a dynamic referrer field in the main section', () => {
    const fields = touristFieldsFactory([])({ referrerType: 'partner' });
    const referrer = fields.find((field) => field.name === 'referrerPartnerId');

    assert.equal(referrer.section, 'main');
  });
});
