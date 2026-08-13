import { el } from '../../lib/dom.js';
import { createDataTable } from '../../ui/table.js';
import { createForm } from '../../ui/form.js';
import { openModal } from '../../ui/modal.js';
import { confirmDialog } from '../../ui/confirmDialog.js';
import { toast } from '../../ui/toast.js';
import { ApiError } from '../../api/client.js';
import { applyFormApiError } from '../../lib/apiErrors.js';
import { sanitizeForApi } from '../../lib/payload.js';

// Общая CRUD-страница для четырёх справочников — партнёров, туроператоров,
// плательщиков и каналов привлечения. Их API не идентичны (см. комментарии
// в js/api/acquisitionChannels.js), поэтому factory принимает конфиг, а не
// пытается свести их к одной форме насильно:
//   - createFields/editFields могут отличаться (у канала code задаётся
//     только при создании);
//   - filters описывает панель фильтров декларативно (search/select/checkbox),
//     потому что не все сущности поддерживают текстовый поиск (каналы — нет);
//   - у сущностей нет version — конфликтов записи здесь не бывает, поэтому
//     это не переиспользует форму туристов/заявок (там version обязателен).
export function renderReferenceCrudPage(config) {
  const {
    title,
    api,
    columns,
    filters = [],
    emptyValues = {},
    createFields,
    editFields,
    fields,
    watch = [],
    entityLabel = () => '',
    deleteVerb = 'Архивировать',
    deleteConfirmVerb = 'архивировать',
    rowToValues = (row) => row,
    toPayload = (values) => values,
  } = config;

  return (container) => {
    const dataTable = createDataTable({
      columns,
      fetchPage: (params) => api.list(params),
      rowActions: (row) => renderRowActions(row),
      getRowKey: (row) => row.id,
    });

    function openFormModal({ modalTitle, fieldsSource, initialValues, submit }) {
      let modalHandle;
      const form = createForm({
        fields: fieldsSource,
        initialValues,
        watch,
        onCancel: () => modalHandle.close(),
        onSubmit: async (values) => {
          try {
            await submit(toPayload(sanitizeForApi(fieldsSource, values)));
            modalHandle.close();
            dataTable.refresh();
          } catch (err) {
            applyFormApiError(form, err, 'Не удалось сохранить запись');
          }
        },
      });
      modalHandle = openModal({ title: modalTitle, content: form.element });
    }

    function openCreateModal() {
      openFormModal({
        modalTitle: `${title} — новая запись`,
        fieldsSource: createFields || fields,
        initialValues: emptyValues,
        submit: async (values) => {
          await api.create(values);
          toast.success('Создано');
        },
      });
    }

    function openEditModal(row) {
      openFormModal({
        modalTitle: `${title} — редактирование`,
        fieldsSource: editFields || fields,
        initialValues: rowToValues(row),
        submit: async (values) => {
          await api.update(row.id, values);
          toast.success('Сохранено');
        },
      });
    }

    async function handleDelete(row) {
      const confirmed = await confirmDialog({
        title: `${deleteVerb}?`,
        message: `Точно ${deleteConfirmVerb} «${entityLabel(row)}»?`,
        confirmLabel: deleteVerb,
        danger: true,
      });
      if (!confirmed) return;

      try {
        await api.remove(row.id);
        toast.success('Готово');
        dataTable.refresh();
      } catch (err) {
        toast.error((err instanceof ApiError && err.message) || 'Не удалось удалить запись');
      }
    }

    function renderRowActions(row) {
      return el('span', { class: 'row-actions' }, [
        el('button', { type: 'button', class: 'btn btn-ghost', onclick: () => openEditModal(row) }, 'Изменить'),
        el('button', { type: 'button', class: 'btn btn-ghost', onclick: () => handleDelete(row) }, deleteVerb),
      ]);
    }

    function renderFilterControl(f) {
      if (f.type === 'checkbox') {
        const input = el('input', { type: 'checkbox', id: `filter-${f.name}` });
        input.addEventListener('change', () => dataTable.setFilters({ [f.name]: input.checked ? 'true' : '' }));
        return el('label', { class: 'field-checkbox-label' }, [input, ` ${f.label}`]);
      }
      if (f.type === 'select') {
        const input = el(
          'select',
          { id: `filter-${f.name}` },
          f.options.map((opt) => el('option', { value: opt.value }, opt.label)),
        );
        input.addEventListener('change', () => dataTable.setFilters({ [f.name]: input.value }));
        return el('div', { class: 'field field--inline' }, [el('label', { for: `filter-${f.name}` }, f.label), input]);
      }

      const input = el('input', { type: 'search', id: `filter-${f.name}`, placeholder: f.placeholder });
      let debounce;
      input.addEventListener('input', () => {
        clearTimeout(debounce);
        debounce = setTimeout(() => dataTable.setFilters({ [f.name]: input.value }), 300);
      });
      return el('div', { class: 'field field--search' }, [el('label', { for: `filter-${f.name}`, class: 'visually-hidden' }, f.label || 'Поиск'), input]);
    }

    const header = el('div', { class: 'section-header' }, [
      el('h1', {}, title),
      el('button', { type: 'button', class: 'btn btn-primary', onclick: openCreateModal }, 'Добавить'),
    ]);
    const toolbar = filters.length > 0 ? el('div', { class: 'table-toolbar' }, filters.map(renderFilterControl)) : null;

    container.replaceChildren(el('div', { class: 'page' }, [header, toolbar, dataTable.element]));
  };
}
