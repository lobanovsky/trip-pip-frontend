import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  TOURIST_FORM_SECTIONS,
  emptyTouristFormValues,
  mapTouristDocumentErrors,
  touristFieldsFactory,
  touristToFormValues,
  touristValuesToInput,
} from './touristFields.js';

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

  test('includes the birth certificate section with free-form identity fields', () => {
    const fields = touristFieldsFactory([])({ referrerType: 'none' });
    const series = fields.find((field) => field.name === 'birthCertificateSeries');
    const number = fields.find((field) => field.name === 'birthCertificateNumber');

    assert.equal(series.section, 'birthCertificate');
    assert.equal(series.mask, undefined);
    assert.equal(series.maxLength, 20);
    assert.equal(number.maxLength, 20);
  });
});

describe('tourist documents payload', () => {
  test('sends documents and never sends the removed flat passport fields', () => {
    const input = touristValuesToInput({
      ...emptyTouristFormValues,
      lastName: 'Петров',
      firstName: 'Малыш',
      birthCertificateSeries: 'I-АБ',
      birthCertificateNumber: '654321',
      birthCertificateIssuedBy: 'Отдел ЗАГС',
    });

    assert.deepEqual(input.documents, [{
      kind: 'birth_certificate',
      series: 'I-АБ',
      number: '654321',
      issuedBy: 'Отдел ЗАГС',
      issueDate: null,
    }]);
    assert.equal('passportSeries' in input, false);
    assert.equal('intlPassportNumber' in input, false);
    assert.equal('birthCertificateSeries' in input, false);
  });

  test('omits completely empty documents but keeps a partially filled document for server validation', () => {
    const emptyInput = touristValuesToInput({ ...emptyTouristFormValues, lastName: 'А', firstName: 'Б' });
    const partialInput = touristValuesToInput({
      ...emptyTouristFormValues,
      lastName: 'А',
      firstName: 'Б',
      passportSeries: '4509',
    });

    assert.deepEqual(emptyInput.documents, []);
    assert.deepEqual(partialInput.documents, [{
      kind: 'rf_passport',
      series: '4509',
      number: null,
      issuedBy: null,
      issueDate: null,
      divisionCode: null,
    }]);
  });

  test('maps documents from GET by kind and ignores unstable document ids', () => {
    const values = touristToFormValues({
      lastName: 'Иванов',
      firstName: 'Иван',
      documents: [
        { id: 'old-id', kind: 'intl_passport', number: '751234567', lastName: 'IVANOV', expiryDate: '2030-01-01' },
        { id: 'another-id', kind: 'birth_certificate', series: 'II-ВА', number: '123456' },
      ],
    });

    assert.equal(values.intlPassportNumber, '751234567');
    assert.equal(values.intlPassportLastName, 'IVANOV');
    assert.equal(values.intlPassportExpiryDate, '2030-01-01');
    assert.equal(values.birthCertificateSeries, 'II-ВА');
    assert.equal(values.birthCertificateNumber, '123456');
    assert.equal('documents' in values, false);
  });

  test('maps indexed backend document errors to visible form fields', () => {
    const documents = [
      { kind: 'intl_passport', number: '123' },
      { kind: 'birth_certificate', series: 'I-АБ' },
    ];
    const mapped = mapTouristDocumentErrors({
      'documents[0].number': 'номер загранпаспорта — 9 цифр',
      'documents[1].number': 'серия и номер обязательны',
      birthDate: 'дата в будущем',
    }, documents);

    assert.deepEqual(mapped, {
      intlPassportNumber: 'номер загранпаспорта — 9 цифр',
      birthCertificateNumber: 'серия и номер обязательны',
      birthDate: 'дата в будущем',
    });
  });
});
