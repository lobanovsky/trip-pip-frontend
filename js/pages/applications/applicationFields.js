import { textField, selectField, dateField, numberField, textareaField } from '../../lib/fields.js';
import * as usersApi from '../../api/users.js';
import * as payersApi from '../../api/payers.js';
import * as tourOperatorsApi from '../../api/tourOperators.js';
import * as touristsApi from '../../api/tourists.js';
import { touristFullName } from '../tourists/touristFields.js';

export const APPLICATION_FORM_SECTIONS = [
  { id: 'participants', title: 'Участники и ответственные' },
  { id: 'trip', title: 'Поездка' },
  { id: 'details', title: 'Стоимость и дополнительно' },
];

export async function loadManagerOptions() {
  const { items } = await usersApi.list({ limit: 100 });
  return items.map((u) => ({ value: u.id, label: u.fullName }));
}

function payerLabel(payer) {
  return payer.companyName || payer.individualName || 'плательщик';
}

// Не зависит от значений (в отличие от touristFieldsFactory/payersConfig.fields) —
// ни одно поле здесь не показывается/скрывается по значению другого.
export function applicationFieldsFactory({ channelOptions = [], managerOptions = [], countryOptions = [] }) {
  return [
    {
      type: 'search-select',
      name: 'customerTouristId',
      section: 'participants',
      label: 'Заказчик (турист)',
      required: true,
      placeholder: 'Начните вводить имя туриста…',
      initialLabelKey: 'customerTouristLabel',
      search: (q) => touristsApi.list({ q, limit: 10 }).then((r) => r.items.map((t) => ({ id: t.id, label: touristFullName(t) }))),
    },
    selectField('managerUserId', 'Менеджер', [{ value: '', label: 'Не назначен' }, ...managerOptions], { section: 'participants' }),
    {
      type: 'search-select',
      name: 'payerId',
      section: 'participants',
      label: 'Плательщик',
      placeholder: 'Начните вводить имя/компанию…',
      initialLabelKey: 'payerLabel',
      search: (q) => payersApi.list({ q, limit: 10 }).then((r) => r.items.map((p) => ({ id: p.id, label: payerLabel(p) }))),
    },
    {
      type: 'search-select',
      name: 'tourOperatorId',
      section: 'trip',
      label: 'Туроператор',
      placeholder: 'Начните вводить название…',
      initialLabelKey: 'tourOperatorLabel',
      search: (q) => tourOperatorsApi.list({ q, limit: 10 }).then((r) => r.items.map((o) => ({ id: o.id, label: o.name }))),
    },
    textField('tourOperatorReference', 'Номер заявки туроператора', { section: 'trip', maxLength: 100 }),
    selectField('countryCode', 'Страна', [{ value: '', label: 'Не указана' }, ...countryOptions], { section: 'trip' }),
    textField('city', 'Город', { section: 'trip' }),
    textField('resort', 'Курорт', { section: 'trip' }),
    textField('hotel', 'Отель', { section: 'trip' }),
    dateField('departDate', 'Дата вылета', { section: 'trip' }),
    dateField('returnDate', 'Дата возвращения', { section: 'trip' }),
    numberField('adults', 'Взрослых', { section: 'trip', min: 0, step: 1 }),
    numberField('children', 'Детей', { section: 'trip', min: 0, step: 1 }),
    textField('priceTotal', 'Стоимость', { section: 'details', help: 'число, например 125000.00' }),
    textField('currency', 'Валюта', { section: 'details', required: true, help: '3 заглавные латинские буквы' }),
    selectField('acquisitionChannelId', 'Канал привлечения', [{ value: '', label: 'Не указан' }, ...channelOptions], { section: 'details' }),
    textareaField('note', 'Заметка', { section: 'details' }),
  ];
}

export const emptyApplicationFormValues = {
  customerTouristId: null,
  customerTouristLabel: '',
  managerUserId: '',
  payerId: null,
  payerLabel: '',
  tourOperatorId: null,
  tourOperatorLabel: '',
  tourOperatorReference: '',
  acquisitionChannelId: '',
  countryCode: '',
  city: '',
  resort: '',
  hotel: '',
  departDate: '',
  returnDate: '',
  adults: '',
  children: '',
  priceTotal: '',
  currency: 'RUB',
  note: '',
};

// Application (из GET) -> значения формы. payerId/tourOperatorId хранят
// только id — подписи для search-select полей подгружаются отдельно, потому
// что заявка отдаёт лишь идентификаторы связанных записей.
export async function applicationToFormValues(application) {
  const [payer, tourOperator] = await Promise.all([
    application.payerId ? payersApi.get(application.payerId).catch(() => null) : null,
    application.tourOperatorId ? tourOperatorsApi.get(application.tourOperatorId).catch(() => null) : null,
  ]);

  const customer = application.tourists?.find((t) => t.role === 'customer');

  return {
    customerTouristId: application.customerTouristId,
    customerTouristLabel: customer?.fullName || '',
    managerUserId: application.managerUserId || '',
    payerId: application.payerId || null,
    payerLabel: payer ? payerLabel(payer) : '',
    tourOperatorId: application.tourOperatorId || null,
    tourOperatorLabel: tourOperator ? tourOperator.name : '',
    tourOperatorReference: application.tourOperatorReference || '',
    acquisitionChannelId: application.acquisitionChannelId || '',
    countryCode: application.countryCode || '',
    city: application.city || '',
    resort: application.resort || '',
    hotel: application.hotel || '',
    departDate: application.departDate || '',
    returnDate: application.returnDate || '',
    adults: application.adults ?? '',
    children: application.children ?? '',
    priceTotal: application.priceTotal || '',
    currency: application.currency || 'RUB',
    note: application.note || '',
  };
}

export function countryOptionsForApplication(countries, currentCode = '') {
  const options = countries
    .filter((country) => country.isActive)
    .map((country) => ({ value: country.code, label: country.name }));

  if (currentCode && !options.some((option) => option.value === currentCode)) {
    const current = countries.find((country) => country.code === currentCode);
    options.push({ value: currentCode, label: current ? `${current.name} (скрыта)` : currentCode });
  }

  return options;
}

export function normalizeLocationName(value) {
  if (value === null || value === undefined) return value;
  const trimmed = String(value).trim();
  if (!trimmed) return null;
  const [first, ...rest] = [...trimmed];
  return `${first.toLocaleUpperCase('ru-RU')}${rest.join('').toLocaleLowerCase('ru-RU')}`;
}

export function normalizeApplicationInput(input) {
  return {
    ...input,
    city: normalizeLocationName(input.city),
    resort: normalizeLocationName(input.resort),
  };
}
