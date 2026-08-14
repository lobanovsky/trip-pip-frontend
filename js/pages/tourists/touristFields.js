import { textField, emailField, selectField, dateField, textareaField } from '../../lib/fields.js';
import * as acquisitionChannelsApi from '../../api/acquisitionChannels.js';
import * as partnersApi from '../../api/partners.js';
import * as touristsApi from '../../api/tourists.js';

export const TOURIST_FORM_SECTIONS = [
  { id: 'main', title: 'Основное' },
  { id: 'passport', title: 'Внутренний паспорт' },
  { id: 'intlPassport', title: 'Загранпаспорт' },
];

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
      textField('passportIssuedBy', 'Кем выдан', { section: 'passport' }),
      dateField('passportIssueDate', 'Дата выдачи', { section: 'passport' }),
      textField('passportDivisionCode', 'Код подразделения', { section: 'passport', help: 'формат 000-000', mask: 'division-code', maxLength: 7 }),

      textField('intlPassportNumber', 'Номер загранпаспорта', { section: 'intlPassport', help: '9 цифр', mask: 'digits', maxLength: 9 }),
      textField('intlPassportLastName', 'Фамилия латиницей', { section: 'intlPassport', help: 'ЗАГЛАВНЫМИ буквами', mask: 'latin-upper' }),
      textField('intlPassportFirstName', 'Имя латиницей', { section: 'intlPassport', help: 'ЗАГЛАВНЫМИ буквами', mask: 'latin-upper' }),
      textField('intlPassportAuthority', 'Кем выдан (загранпаспорт)', { section: 'intlPassport' }),
      dateField('intlPassportIssueDate', 'Дата выдачи загранпаспорта', { section: 'intlPassport' }),
      dateField('intlPassportExpiryDate', 'Срок действия загранпаспорта', { section: 'intlPassport' }),
    ];
  };
}

// values -> TouristInput, отбрасывая виртуальные UI-поля и оставляя ровно
// одно из referrerPartnerId/referrerTouristId в соответствии с referrerType.
//
// Пустая строка конвертируется в null для всех опциональных полей: у
// большинства из них в схеме — CHECK на регэкспе или enum (пол, серия/номер
// паспорта, код подразделения, ФИО латиницей и т.д.), а CHECK пропускает
// только NULL, не ''. То же верно для *string-UUID полей — Postgres не может
// скастовать '' в uuid (ошибка 22P02), которую бэкенд намеренно превращает в
// 404 "не найдено", как и любой другой невалидный id (см. store.mapError).
// lastName/firstName сюда не попадают пустыми — их бы отсеяла клиентская
// валидация до сабмита.
export function touristValuesToInput(values) {
  const { referrerType, referrerPartnerLabel, referrerTouristLabel, ...rest } = values;

  const input = {};
  for (const [key, value] of Object.entries(rest)) {
    input[key] = value === '' ? null : value;
  }

  input.referrerPartnerId = referrerType === 'partner' ? values.referrerPartnerId || null : null;
  input.referrerTouristId = referrerType === 'tourist' ? values.referrerTouristId || null : null;

  return input;
}

// Tourist (из GET) -> значения формы, включая производный referrerType и
// подписи для search-select полей (сам турист не хранит имена рекомендателей,
// поэтому их приходится подгружать отдельно — см. touristFormPage.js).
export function touristToFormValues(tourist, { referrerPartnerLabel = '', referrerTouristLabel = '' } = {}) {
  let referrerType = 'none';
  if (tourist.referrerPartnerId) referrerType = 'partner';
  else if (tourist.referrerTouristId) referrerType = 'tourist';

  return {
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
    passportSeries: tourist.passportSeries || '',
    passportNumber: tourist.passportNumber || '',
    passportIssuedBy: tourist.passportIssuedBy || '',
    passportIssueDate: tourist.passportIssueDate || '',
    passportDivisionCode: tourist.passportDivisionCode || '',
    intlPassportNumber: tourist.intlPassportNumber || '',
    intlPassportLastName: tourist.intlPassportLastName || '',
    intlPassportFirstName: tourist.intlPassportFirstName || '',
    intlPassportAuthority: tourist.intlPassportAuthority || '',
    intlPassportIssueDate: tourist.intlPassportIssueDate || '',
    intlPassportExpiryDate: tourist.intlPassportExpiryDate || '',
    note: tourist.note || '',
  };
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
  note: '',
};
