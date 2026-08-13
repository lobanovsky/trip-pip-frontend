import { textField, selectField, dateField, numberField, textareaField } from '../../lib/fields.js';
import * as usersApi from '../../api/users.js';
import * as payersApi from '../../api/payers.js';
import * as tourOperatorsApi from '../../api/tourOperators.js';
import * as touristsApi from '../../api/tourists.js';
import { touristFullName } from '../tourists/touristFields.js';

export async function loadManagerOptions() {
  const { items } = await usersApi.list({ limit: 100 });
  return items.map((u) => ({ value: u.id, label: u.fullName }));
}

function payerLabel(payer) {
  return payer.companyName || payer.individualName || 'плательщик';
}

// Не зависит от значений (в отличие от touristFieldsFactory/payersConfig.fields) —
// ни одно поле здесь не показывается/скрывается по значению другого.
export function applicationFieldsFactory({ channelOptions, managerOptions }) {
  return [
    {
      type: 'search-select',
      name: 'customerTouristId',
      label: 'Заказчик (турист)',
      required: true,
      placeholder: 'Начните вводить имя туриста…',
      initialLabelKey: 'customerTouristLabel',
      search: (q) => touristsApi.list({ q, limit: 10 }).then((r) => r.items.map((t) => ({ id: t.id, label: touristFullName(t) }))),
    },
    selectField('managerUserId', 'Менеджер', [{ value: '', label: 'Не назначен' }, ...managerOptions]),
    {
      type: 'search-select',
      name: 'payerId',
      label: 'Плательщик',
      placeholder: 'Начните вводить имя/компанию…',
      initialLabelKey: 'payerLabel',
      search: (q) => payersApi.list({ q, limit: 10 }).then((r) => r.items.map((p) => ({ id: p.id, label: payerLabel(p) }))),
    },
    {
      type: 'search-select',
      name: 'tourOperatorId',
      label: 'Туроператор',
      placeholder: 'Начните вводить название…',
      initialLabelKey: 'tourOperatorLabel',
      search: (q) => tourOperatorsApi.list({ q, limit: 10 }).then((r) => r.items.map((o) => ({ id: o.id, label: o.name }))),
    },
    selectField('acquisitionChannelId', 'Канал привлечения', [{ value: '', label: 'Не указан' }, ...channelOptions]),
    textField('country', 'Страна'),
    textField('city', 'Город'),
    textField('resort', 'Курорт'),
    textField('hotel', 'Отель'),
    dateField('departDate', 'Дата вылета'),
    dateField('returnDate', 'Дата возвращения'),
    numberField('adults', 'Взрослых', { min: 0, step: 1 }),
    numberField('children', 'Детей', { min: 0, step: 1 }),
    textField('priceTotal', 'Стоимость', { help: 'число, например 125000.00' }),
    textField('currency', 'Валюта', { required: true, help: '3 заглавные латинские буквы' }),
    textareaField('note', 'Заметка'),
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
  acquisitionChannelId: '',
  country: '',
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
    acquisitionChannelId: application.acquisitionChannelId || '',
    country: application.country || '',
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
