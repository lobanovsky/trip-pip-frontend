import { el } from '../../lib/dom.js';
import * as applicationsApi from '../../api/applications.js';
import { formatDate } from '../../lib/format.js';
import { confirmDialog } from '../../ui/confirmDialog.js';
import { toast } from '../../ui/toast.js';
import { ApiError } from '../../api/client.js';

const KIND_LABELS = {
  booking: 'Бронирование',
  payment: 'Оплата',
  documents: 'Документы',
  visa: 'Виза',
  departure: 'Вылет',
  return: 'Возвращение',
  other: 'Другое',
};

export function renderDeadlinesPanel(applicationId, deadlineKinds) {
  const list = el('ul', { class: 'deadlines-list' });

  async function load() {
    list.replaceChildren(el('li', { class: 'placeholder-page' }, 'Загрузка…'));
    try {
      const { items } = await applicationsApi.deadlines.list(applicationId);
      renderList(items);
    } catch (err) {
      list.replaceChildren(el('li', { class: 'placeholder-page' }, (err instanceof ApiError && err.message) || 'Не удалось загрузить'));
    }
  }

  function renderList(items) {
    if (items.length === 0) {
      list.replaceChildren(el('li', { class: 'placeholder-page' }, 'Дедлайнов пока нет'));
      return;
    }
    list.replaceChildren(
      ...items.map((d) => {
        const completed = !!d.completedAt;
        return el('li', { class: completed ? 'deadline-completed' : 'deadline-item' }, [
          el('span', {}, `${KIND_LABELS[d.kind] || d.kind}: ${formatDate(d.dueDate)}${d.note ? ` — ${d.note}` : ''}`),
          el('span', { class: 'row-actions' }, [
            el('button', { type: 'button', class: 'btn btn-ghost', onclick: () => toggleComplete(d) }, completed ? 'Снять отметку' : 'Выполнено'),
            el('button', { type: 'button', class: 'btn btn-ghost', onclick: () => remove(d) }, 'Удалить'),
          ]),
        ]);
      }),
    );
  }

  async function toggleComplete(d) {
    try {
      await applicationsApi.deadlines.update(applicationId, d.id, { completed: !d.completedAt });
      load();
    } catch (err) {
      toast.error((err instanceof ApiError && err.message) || 'Не удалось обновить дедлайн');
    }
  }

  async function remove(d) {
    const confirmed = await confirmDialog({
      title: 'Удалить дедлайн?',
      message: 'Это действие нельзя отменить.',
      confirmLabel: 'Удалить',
      danger: true,
    });
    if (!confirmed) return;

    try {
      await applicationsApi.deadlines.remove(applicationId, d.id);
      toast.success('Дедлайн удалён');
      load();
    } catch (err) {
      toast.error((err instanceof ApiError && err.message) || 'Не удалось удалить дедлайн');
    }
  }

  function renderAddForm() {
    const kindSelect = el(
      'select',
      { 'aria-label': 'Вид дедлайна' },
      deadlineKinds.map((k) => el('option', { value: k }, KIND_LABELS[k] || k)),
    );
    const dateInput = el('input', { type: 'date', 'aria-label': 'Срок' });
    const noteInput = el('input', { type: 'text', placeholder: 'Заметка (необязательно)', 'aria-label': 'Заметка' });
    const addButton = el('button', { type: 'button', class: 'btn btn-ghost' }, 'Добавить дедлайн');

    addButton.addEventListener('click', async () => {
      if (!dateInput.value) {
        toast.error('Укажите дату');
        return;
      }
      try {
        await applicationsApi.deadlines.create(applicationId, { kind: kindSelect.value, dueDate: dateInput.value, note: noteInput.value || null });
        dateInput.value = '';
        noteInput.value = '';
        toast.success('Дедлайн добавлен');
        load();
      } catch (err) {
        toast.error((err instanceof ApiError && err.message) || 'Не удалось добавить дедлайн');
      }
    });

    return el('div', { class: 'deadline-add-form' }, [kindSelect, dateInput, noteInput, addButton]);
  }

  load();

  return el('section', {}, [el('h2', {}, 'Дедлайны'), list, renderAddForm()]);
}
