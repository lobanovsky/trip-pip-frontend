import { textField, emailField, selectField, dateField, textareaField } from '../../lib/fields.js';
import * as acquisitionChannelsApi from '../../api/acquisitionChannels.js';
import * as partnersApi from '../../api/partners.js';
import * as touristsApi from '../../api/tourists.js';

export const TOURIST_FORM_SECTIONS = [
  { id: 'main', title: 'Основное' },
  { id: 'passport', title: 'Паспорт РФ' },
  { id: 'intlPassport', title: 'Загранпаспорт' },
  { id: 'birthCertificate', title: 'Свидетельство о рождении' },
];

const DOCUMENT_CONFIGS = [
  {
    kind: 'rf_passport',
    fields: {
      passportSeries: 'series',
      passportNumber: 'number',
      passportIssuedBy: 'issuedBy',
      passportIssueDate: 'issueDate',
      passportDivisionCode: 'divisionCode',
    },
    errorFallback: 'passportNumber',
  },
  {
    kind: 'intl_passport',
    fields: {
      intlPassportNumber: 'number',
      intlPassportLastName: 'lastName',
      intlPassportFirstName: 'firstName',
      intlPassportAuthority: 'issuedBy',
      intlPassportIssueDate: 'issueDate',
      intlPassportExpiryDate: 'expiryDate',
    },
    errorFallback: 'intlPassportNumber',
  },
  {
    kind: 'birth_certificate',
    fields: {
      birthCertificateSeries: 'series',
      birthCertificateNumber: 'number',
      birthCertificateIssuedBy: 'issuedBy',
      birthCertificateIssueDate: 'issueDate',
    },
    errorFallback: 'birthCertificateNumber',
  },
];

const DOCUMENT_FORM_FIELDS = new Set(DOCUMENT_CONFIGS.flatMap((config) => Object.keys(config.fields)));

export function touristFullName(tourist) {
  return [tourist.lastName, tourist.firstName, tourist.middleName].filter(Boolean).join(' ');
}

export async function loadChannelOptions() {
  const { items } = await acquisitionChannelsApi.list({ activeOnly: true });
  return items.map((c) => ({ value: c.id, label: c.name }));
}

// Поля туриста зависят от значения referrerType (виртуальное, серверу не
// отправляется) — переключает, показывать ли поиск партнёра или туриста для
// поля «рекомендатель» (referrerPartnerId/referrerTouristId взаимоисключающие,
// см. TouristInput.Validate на бэкенде). watch: ['referrerType'] обязателен
// при передаче этой функции в createForm.
export function touristFieldsFactory(channelOptions) {
  return (values) => {
    const referrerType = values.referrerType || 'none';

    const referrerFields = [];
    if (referrerType === 'partner') {
      referrerFields.push({
        type: 'search-select',
        name: 'referrerPartnerId',
        section: 'main',
        label: 'Партнёр-рекомендатель',
        placeholder: 'Начните вводить имя партнёра…',
        initialLabelKey: 'referrerPartnerLabel',
        search: (q) => partnersApi.list({ q, limit: 10 }).then((r) => r.items.map((p) => ({ id: p.id, label: p.name }))),
      });
    } else if (referrerType === 'tourist') {
      referrerFields.push({
        type: 'search-select',
        name: 'referrerTouristId',
        section: 'main',
        label: 'Турист-рекомендатель',
        placeholder: 'Начните вводить имя туриста…',
        initialLabelKey: 'referrerTouristLabel',
        search: (q) => touristsApi.list({ q, limit: 10 }).then((r) => r.items.map((t) => ({ id: t.id, label: touristFullName(t) }))),
      });
    }

    return [
      textField('lastName', 'Фамилия', { required: true, section: 'main' }),
      textField('firstName', 'Имя', { required: true, section: 'main' }),
      textField('middleName', 'Отчество', { section: 'main' }),
      dateField('birthDate', 'Дата рождения', { section: 'main' }),
      selectField('gender', 'Пол', [
        { value: '', label: 'Не указан' },
        { value: 'male', label: 'Мужской' },
        { value: 'female', label: 'Женский' },
      ], { section: 'main' }),
      textField('phone', 'Телефон', { section: 'main' }),
      emailField('email', 'Email', { section: 'main' }),
      selectField('acquisitionChannelId', 'Канал привлечения', [{ value: '', label: 'Не указан' }, ...channelOptions], { section: 'main' }),
      selectField('referrerType', 'Рекомендатель', [
        { value: 'none', label: 'Нет' },
        { value: 'partner', label: 'Партнёр' },
        { value: 'tourist', label: 'Турист' },
      ], { section: 'main' }),
      ...referrerFields,
      textareaField('note', 'Заметка', { section: 'main' }),

      textField('passportSeries', 'Серия паспорта', { section: 'passport', help: '4 цифры', mask: 'digits', maxLength: 4 }),
      textField('passportNumber', 'Номер паспорта', { section: 'passport', help: '6 цифр', mask: 'digits', maxLength: 6 }),
      textField('passportIssuedBy', 'Кем выдан', { section: 'passport', maxLength: 255 }),
      dateField('passportIssueDate', 'Дата выдачи', { section: 'passport' }),
      textField('passportDivisionCode', 'Код подразделения', { section: 'passport', help: 'формат 000-000', mask: 'division-code', maxLength: 7 }),

      textField('intlPassportNumber', 'Номер загранпаспорта', { section: 'intlPassport', help: '9 цифр', mask: 'digits', maxLength: 9 }),
      textField('intlPassportLastName', 'Фамилия латиницей', { section: 'intlPassport', help: 'ЗАГЛАВНЫМИ буквами', mask: 'latin-upper' }),
      textField('intlPassportFirstName', 'Имя латиницей', { section: 'intlPassport', help: 'ЗАГЛАВНЫМИ буквами', mask: 'latin-upper' }),
      textField('intlPassportAuthority', 'Кем выдан (загранпаспорт)', { section: 'intlPassport', maxLength: 255 }),
      dateField('intlPassportIssueDate', 'Дата выдачи загранпаспорта', { section: 'intlPassport' }),
      dateField('intlPassportExpiryDate', 'Срок действия загранпаспорта', { section: 'intlPassport' }),

      textField('birthCertificateSeries', 'Серия свидетельства', { section: 'birthCertificate', maxLength: 20 }),
      textField('birthCertificateNumber', 'Номер свидетельства', { section: 'birthCertificate', maxLength: 20 }),
      textField('birthCertificateIssuedBy', 'Кем выдано', { section: 'birthCertificate', maxLength: 255 }),
      dateField('birthCertificateIssueDate', 'Дата выдачи', { section: 'birthCertificate' }),
    ];
  };
}

// values -> TouristInput: плоские UI-поля документов собираются в documents,
// а из referrerPartnerId/referrerTouristId остаётся ровно одно поле по referrerType.
//
// Пустая строка конвертируется в null для всех опциональных полей: у
// большинства из них в схеме — CHECK на регэкспе или enum, а CHECK пропускает только
// NULL, не ''. То же верно для *string-UUID полей — Postgres не может
// скастовать '' в uuid (ошибка 22P02), которую бэкенд намеренно превращает в
// 404 "не найдено", как и любой другой невалидный id (см. store.mapError).
// lastName/firstName сюда не попадают пустыми — их бы отсеяла клиентская
// валидация до сабмита.
export function touristValuesToInput(values) {
  const { referrerType, referrerPartnerLabel, referrerTouristLabel, ...rest } = values;

  const input = {};
  for (const [key, value] of Object.entries(rest)) {
    if (DOCUMENT_FORM_FIELDS.has(key)) continue;
    input[key] = value === '' ? null : value;
  }

  input.referrerPartnerId = referrerType === 'partner' ? values.referrerPartnerId || null : null;
  input.referrerTouristId = referrerType === 'tourist' ? values.referrerTouristId || null : null;
  input.documents = DOCUMENT_CONFIGS.map((config) => documentFromValues(values, config)).filter(Boolean);

  return input;
}

function documentFromValues(values, config) {
  const entries = Object.entries(config.fields).map(([formField, apiField]) => [apiField, values[formField] || null]);
  if (!entries.some(([, value]) => value !== null)) return null;
  return Object.fromEntries([['kind', config.kind], ...entries]);
}

export function mapTouristDocumentErrors(fieldErrors, documents) {
  const mapped = {};
  for (const [field, message] of Object.entries(fieldErrors || {})) {
    const match = /^documents\[(\d+)]\.([A-Za-z]+)$/.exec(field);
    if (!match) {
      mapped[field] = message;
      continue;
    }

    const document = documents?.[Number(match[1])];
    const config = DOCUMENT_CONFIGS.find((item) => item.kind === document?.kind);
    if (!config) {
      mapped[field] = message;
      continue;
    }
    const apiField = match[2];
    const formField = Object.entries(config.fields).find(([, value]) => value === apiField)?.[0] || config.errorFallback;
    mapped[formField] = message;
  }
  return mapped;
}

// Tourist (из GET) -> значения формы, включая производный referrerType и
// подписи для search-select полей (сам турист не хранит имена рекомендателей,
// поэтому их приходится подгружать отдельно — см. touristFormPage.js).
export function touristToFormValues(tourist, { referrerPartnerLabel = '', referrerTouristLabel = '' } = {}) {
  let referrerType = 'none';
  if (tourist.referrerPartnerId) referrerType = 'partner';
  else if (tourist.referrerTouristId) referrerType = 'tourist';

  const values = {
    lastName: tourist.lastName || '',
    firstName: tourist.firstName || '',
    middleName: tourist.middleName || '',
    birthDate: tourist.birthDate || '',
    gender: tourist.gender || '',
    phone: tourist.phone || '',
    email: tourist.email || '',
    acquisitionChannelId: tourist.acquisitionChannelId || '',
    referrerType,
    referrerPartnerId: tourist.referrerPartnerId || null,
    referrerTouristId: tourist.referrerTouristId || null,
    referrerPartnerLabel,
    referrerTouristLabel,
    note: tourist.note || '',
  };

  for (const config of DOCUMENT_CONFIGS) {
    const document = (tourist.documents || []).find((item) => item.kind === config.kind) || {};
    for (const [formField, apiField] of Object.entries(config.fields)) {
      values[formField] = document[apiField] || '';
    }
  }

  return values;
}

export const emptyTouristFormValues = {
  lastName: '',
  firstName: '',
  middleName: '',
  birthDate: '',
  gender: 'male',
  phone: '',
  email: '',
  acquisitionChannelId: '',
  referrerType: 'none',
  referrerPartnerId: null,
  referrerTouristId: null,
  passportSeries: '',
  passportNumber: '',
  passportIssuedBy: '',
  passportIssueDate: '',
  passportDivisionCode: '',
  intlPassportNumber: '',
  intlPassportLastName: '',
  intlPassportFirstName: '',
  intlPassportAuthority: '',
  intlPassportIssueDate: '',
  intlPassportExpiryDate: '',
  birthCertificateSeries: '',
  birthCertificateNumber: '',
  birthCertificateIssuedBy: '',
  birthCertificateIssueDate: '',
  note: '',
};
