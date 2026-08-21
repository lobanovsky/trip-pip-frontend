import { el } from '../../lib/dom.js';
import { createDataTable } from '../../ui/table.js';
import { createForm } from '../../ui/form.js';
import { openModal } from '../../ui/modal.js';
import { toast } from '../../ui/toast.js';
import { applyFormApiError } from '../../lib/apiErrors.js';
import { textField, emailField, passwordField } from '../../lib/fields.js';
import * as usersApi from '../../api/users.js';
import { formatDateTime } from '../../lib/format.js';
import { updateCurrentUser } from '../../state/session.js';

const CREATE_FIELDS = [
  textField('fullName', 'Имя', { required: true }),
  emailField('email', 'Email', { required: true }),
  passwordField('password', 'Пароль', { required: true, minLength: 12, help: 'не короче 12 символов' }),
];
const EDIT_FIELDS = [textField('fullName', 'Имя', { required: true })];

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
    rowActions: (row) =>
      el(
        'span',
        { class: 'row-actions' },
        el('button', { type: 'button', class: 'btn btn-ghost', onclick: () => openEditModal(row) }, 'Изменить имя'),
      ),
    emptyMessage: 'Сотрудники не найдены',
  });

  function openCreateModal() {
    let modalHandle;
    const form = createForm({
      fields: CREATE_FIELDS,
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

  function openEditModal(row) {
    let modalHandle;
    const form = createForm({
      fields: EDIT_FIELDS,
      initialValues: { fullName: row.fullName },
      submitLabel: 'Сохранить',
      onCancel: () => modalHandle.close(),
      onSubmit: async (values) => {
        try {
          const updated = await usersApi.update(row.id, { fullName: values.fullName.trim() });
          updateCurrentUser(updated);
          toast.success('Имя изменено');
          modalHandle.close();
          dataTable.refresh();
        } catch (err) {
          applyFormApiError(form, err, 'Не удалось изменить имя');
        }
      },
    });
    modalHandle = openModal({ title: 'Изменить имя сотрудника', content: form.element });
  }

  const header = el('div', { class: 'section-header' }, [
    el('h1', {}, 'Пользователи'),
    el('button', { type: 'button', class: 'btn btn-primary', onclick: openCreateModal }, 'Добавить'),
  ]);

  container.replaceChildren(el('div', { class: 'page' }, [header, dataTable.element]));
}
