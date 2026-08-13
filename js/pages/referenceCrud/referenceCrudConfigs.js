import * as partnersApi from '../../api/partners.js';
import * as tourOperatorsApi from '../../api/tourOperators.js';
import * as payersApi from '../../api/payers.js';
import * as acquisitionChannelsApi from '../../api/acquisitionChannels.js';
import { textField, emailField, selectField, checkboxField, numberField, textareaField } from '../../lib/fields.js';
import { formatPhone } from '../../lib/format.js';

// person/company и individual/company ниже — те же два фиксированных
// варианта, что бэкенд хранит как литералы в internal/httpapi/references.go
// (partnerKinds, payerKinds), а не строит из таблицы. Если бэкенд когда-нибудь
// сделает их настраиваемыми через /api/references, эти списки тоже нужно
// будет туда перевести.

export const partnersConfig = {
  title: 'Партнёры',
  api: { list: partnersApi.list, create: partnersApi.create, update: partnersApi.update, remove: partnersApi.archive },
  deleteVerb: 'Архивировать',
  deleteConfirmVerb: 'архивировать',
  entityLabel: (row) => row.name,
  filters: [{ name: 'q', type: 'search', placeholder: 'Поиск по имени' }],
  columns: [
    { key: 'name', label: 'Имя' },
    { key: 'kind', label: 'Тип', render: (row) => (row.kind === 'company' ? 'Компания' : 'Физлицо') },
    { key: 'phone', label: 'Телефон', render: (row) => formatPhone(row.phone) },
    { key: 'email', label: 'Email' },
    { key: 'isActive', label: 'Статус', render: (row) => (row.isActive ? 'Активен' : 'Архив') },
  ],
  emptyValues: { kind: 'person', name: '', phone: '', email: '', note: '' },
  fields: [
    textField('name', 'Имя', { required: true }),
    selectField(
      'kind',
      'Тип',
      [
        { value: 'person', label: 'Физлицо' },
        { value: 'company', label: 'Компания' },
      ],
      { required: true },
    ),
    textField('phone', 'Телефон'),
    emailField('email', 'Email'),
    textareaField('note', 'Заметка'),
  ],
};

export const tourOperatorsConfig = {
  title: 'Туроператоры',
  api: { list: tourOperatorsApi.list, create: tourOperatorsApi.create, update: tourOperatorsApi.update, remove: tourOperatorsApi.archive },
  deleteVerb: 'Архивировать',
  deleteConfirmVerb: 'архивировать',
  entityLabel: (row) => row.name,
  filters: [{ name: 'q', type: 'search', placeholder: 'Поиск по названию' }],
  columns: [
    { key: 'name', label: 'Название' },
    { key: 'inn', label: 'ИНН' },
    { key: 'contactPhone', label: 'Телефон', render: (row) => formatPhone(row.contactPhone) },
    { key: 'contactEmail', label: 'Email' },
    { key: 'isActive', label: 'Статус', render: (row) => (row.isActive ? 'Активен' : 'Архив') },
  ],
  emptyValues: { name: '', inn: '', contactPhone: '', contactEmail: '', website: '', note: '' },
  fields: [
    textField('name', 'Название', { required: true }),
    textField('inn', 'ИНН', { help: '10 или 12 цифр' }),
    textField('contactPhone', 'Телефон'),
    emailField('contactEmail', 'Email'),
    textField('website', 'Сайт'),
    textareaField('note', 'Заметка'),
  ],
};

export const payersConfig = {
  title: 'Плательщики',
  api: { list: payersApi.list, create: payersApi.create, update: payersApi.update, remove: payersApi.archive },
  deleteVerb: 'Архивировать',
  deleteConfirmVerb: 'архивировать',
  entityLabel: (row) => row.companyName || row.individualName || 'плательщик',
  filters: [
    { name: 'q', type: 'search', placeholder: 'Поиск по имени/компании' },
    {
      name: 'kind',
      type: 'select',
      label: 'Вид',
      options: [
        { value: '', label: 'Все виды' },
        { value: 'individual', label: 'Физлицо' },
        { value: 'company', label: 'Компания' },
      ],
    },
  ],
  columns: [
    { key: 'label', label: 'Плательщик', render: (row) => row.companyName || row.individualName || '—' },
    { key: 'kind', label: 'Вид', render: (row) => (row.kind === 'company' ? 'Компания' : 'Физлицо') },
    { key: 'contactPhone', label: 'Телефон', render: (row) => formatPhone(row.contactPhone) },
    { key: 'contactEmail', label: 'Email' },
  ],
  emptyValues: {
    kind: 'individual',
    individualName: '',
    companyName: '',
    inn: '',
    kpp: '',
    ogrn: '',
    legalAddress: '',
    bankDetails: '',
    contactPhone: '',
    contactEmail: '',
  },
  watch: ['kind'],
  // Прикрепление физлица-плательщика к существующему туристу (Payer.touristId)
  // сознательно отложено: виджет поиска туриста появится вместе с модулем
  // Tourists (следующий шаг сборки); пока форма всегда пишет свободный
  // individualName, что Validate() на бэкенде принимает как есть.
  fields: (values) => {
    const kindField = selectField(
      'kind',
      'Вид',
      [
        { value: 'individual', label: 'Физлицо' },
        { value: 'company', label: 'Компания' },
      ],
      { required: true },
    );

    const kindSpecificFields =
      values.kind === 'company'
        ? [
            textField('companyName', 'Название компании', { required: true }),
            textField('inn', 'ИНН', { required: true, help: '10 или 12 цифр' }),
            textField('kpp', 'КПП', { help: '9 цифр' }),
            textField('ogrn', 'ОГРН', { help: '13 или 15 цифр' }),
            textareaField('legalAddress', 'Юридический адрес'),
            textareaField('bankDetails', 'Банковские реквизиты'),
          ]
        : [textField('individualName', 'Имя плательщика', { required: true })];

    return [kindField, ...kindSpecificFields, textField('contactPhone', 'Телефон'), emailField('contactEmail', 'Email')];
  },
};

export const acquisitionChannelsConfig = {
  title: 'Каналы привлечения',
  api: {
    list: acquisitionChannelsApi.list,
    create: acquisitionChannelsApi.create,
    update: acquisitionChannelsApi.update,
    remove: acquisitionChannelsApi.remove,
  },
  deleteVerb: 'Удалить',
  deleteConfirmVerb: 'безвозвратно удалить',
  entityLabel: (row) => row.name,
  filters: [{ name: 'activeOnly', type: 'checkbox', label: 'Только активные' }],
  columns: [
    { key: 'name', label: 'Название' },
    { key: 'code', label: 'Код' },
    { key: 'sortOrder', label: 'Порядок' },
    { key: 'isActive', label: 'Статус', render: (row) => (row.isActive ? 'Активен' : 'Отключён') },
  ],
  emptyValues: { code: '', name: '', sortOrder: 100 },
  rowToValues: (row) => ({ name: row.name, isActive: row.isActive, sortOrder: row.sortOrder }),
  // code задаётся только при создании — PATCH /acquisition-channels/{id}
  // его не принимает (см. js/api/acquisitionChannels.js).
  createFields: [
    textField('code', 'Код', { required: true, help: 'латинские строчные буквы, цифры, подчёркивание' }),
    textField('name', 'Название', { required: true }),
    numberField('sortOrder', 'Порядок сортировки'),
  ],
  editFields: [
    textField('name', 'Название', { required: true }),
    checkboxField('isActive', 'Активен'),
    numberField('sortOrder', 'Порядок сортировки'),
  ],
};
