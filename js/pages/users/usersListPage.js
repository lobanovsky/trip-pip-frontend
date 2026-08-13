import { el } from '../../lib/dom.js';
import { createDataTable } from '../../ui/table.js';
import { createForm } from '../../ui/form.js';
import { openModal } from '../../ui/modal.js';
import { toast } from '../../ui/toast.js';
import { applyFormApiError } from '../../lib/apiErrors.js';
import { textField, emailField, passwordField } from '../../lib/fields.js';
import * as usersApi from '../../api/users.js';
import { formatDateTime } from '../../lib/format.js';

const FIELDS = [
  textField('fullName', 'Имя', { required: true }),
  emailField('email', 'Email', { required: true }),
  passwordField('password', 'Пароль', { required: true, minLength: 12, help: 'не короче 12 символов' }),
];

export async function usersListPage(container) {
  const dataTable = createDataTable({
    columns: [
      { key: 'fullName', label: 'Имя' },
      { key: 'email', label: 'Email' },
      { key: 'isActive', label: 'Статус', render: (row) => (row.isActive ? 'Активен' : 'Отключён') },
      { key: 'lastLoginAt', label: 'Последний вход', render: (row) => formatDateTime(row.lastLoginAt) },
    ],
    fetchPage: (params) => usersApi.list(params),
    getRowKey: (row) => row.id,
    emptyMessage: 'Сотрудники не найдены',
  });

  function openCreateModal() {
    let modalHandle;
    const form = createForm({
      fields: FIELDS,
      initialValues: { fullName: '', email: '', password: '' },
      submitLabel: 'Создать',
      onCancel: () => modalHandle.close(),
      onSubmit: async (values) => {
        try {
          await usersApi.create(values);
          toast.success('Сотрудник добавлен');
          modalHandle.close();
          dataTable.refresh();
        } catch (err) {
          applyFormApiError(form, err, 'Не удалось создать пользователя');
        }
      },
    });
    modalHandle = openModal({ title: 'Новый сотрудник', content: form.element });
  }

  const header = el('div', { class: 'section-header' }, [
    el('h1', {}, 'Пользователи'),
    el('button', { type: 'button', class: 'btn btn-primary', onclick: openCreateModal }, 'Добавить'),
  ]);

  container.replaceChildren(el('div', { class: 'page' }, [header, dataTable.element]));
}
