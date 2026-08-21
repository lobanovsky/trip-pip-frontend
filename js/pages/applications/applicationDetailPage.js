import { el } from '../../lib/dom.js';
import * as applicationsApi from '../../api/applications.js';
import * as payersApi from '../../api/payers.js';
import * as tourOperatorsApi from '../../api/tourOperators.js';
import * as touristsApi from '../../api/tourists.js';
import { getReferences } from '../../api/references.js';
import { touristFullName, loadChannelOptions } from '../tourists/touristFields.js';
import { loadManagerOptions } from './applicationFields.js';
import { renderDeadlinesPanel } from './deadlinesPanel.js';
import { formatDate, formatDateTime, formatMoney } from '../../lib/format.js';
import { statusBadge, statusLabel } from '../../ui/statusBadge.js';
import { createSearchSelect } from '../../ui/searchSelect.js';
import { openModal } from '../../ui/modal.js';
import { confirmDialog } from '../../ui/confirmDialog.js';
import { toast } from '../../ui/toast.js';
import { ApiError } from '../../api/client.js';
import { goTo } from '../../state/nav.js';
import { renderApplicationFinancePanel } from './applicationFinancePanel.js';
import { createApplicationStatusControl } from './applicationStatusControl.js';

function renderFieldList(items) {
  return el(
    'dl',
    { class: 'detail-list' },
    items.flatMap(([label, value]) => [el('dt', {}, label), el('dd', {}, value || '—')]),
  );
}

export async function applicationDetailPage(container, params) {
  const { id } = params;

  const [application, references, channelOptions, managerOptions] = await Promise.all([
    applicationsApi.get(id),
    getReferences(),
    loadChannelOptions().catch(() => []),
    loadManagerOptions().catch(() => []),
  ]);

  const [payer, tourOperator] = await Promise.all([
    application.payerId ? payersApi.get(application.payerId).catch(() => null) : null,
    application.tourOperatorId ? tourOperatorsApi.get(application.tourOperatorId).catch(() => null) : null,
  ]);

  const channelName = channelOptions.find((c) => c.value === application.acquisitionChannelId)?.label;
  const managerName = managerOptions.find((m) => m.value === application.managerUserId)?.label;
  const payerName = payer ? payer.companyName || payer.individualName : null;

  const historyResult = await applicationsApi.history(id, { limit: 20 }).catch(() => ({ items: [] }));

  let currentApplication = application;
  let statusControl;

  function rerender() {
    return applicationDetailPage(container, params);
  }

  async function handleArchive() {
    const confirmed = await confirmDialog({
      title: 'Архивировать?',
      message: `Точно архивировать заявку № ${currentApplication.number}?`,
      confirmLabel: 'Архивировать',
      danger: true,
    });
    if (!confirmed) return;

    try {
      await applicationsApi.archive(id);
      toast.success('Заявка архивирована');
      goTo('/applications');
    } catch (err) {
      toast.error((err instanceof ApiError && err.message) || 'Не удалось архивировать');
    }
  }

  async function changeStatus(status) {
    if (status === 'cancelled') {
      openCancelModal();
      return;
    }
    statusControl.setBusy(true);
    try {
      await applicationsApi.changeStatus(id, status, null);
      toast.success(`Статус изменён: ${statusLabel(status)}`);
      await rerender();
    } catch (err) {
      statusControl.setBusy(false);
      toast.error((err instanceof ApiError && err.message) || 'Не удалось изменить статус');
    }
  }

  function openCancelModal() {
    const reasonInput = el('textarea', { rows: 3, required: true });
    const errorEl = el('div', { class: 'form-error' });
    errorEl.hidden = true;

    const confirmButton = el(
      'button',
      {
        type: 'button',
        class: 'btn btn-danger',
        onclick: async () => {
          if (!reasonInput.value.trim()) {
            errorEl.hidden = false;
            errorEl.textContent = 'Укажите причину отмены';
            return;
          }
          confirmButton.disabled = true;
          try {
            await applicationsApi.changeStatus(id, 'cancelled', reasonInput.value.trim());
            toast.success('Заявка отменена');
            modal.close();
            await rerender();
          } catch (err) {
            confirmButton.disabled = false;
            errorEl.hidden = false;
            errorEl.textContent = (err instanceof ApiError && err.message) || 'Не удалось отменить заявку';
          }
        },
      },
      'Отменить заявку',
    );

    const content = el('div', {}, [
      errorEl,
      el('div', { class: 'field' }, [el('label', {}, 'Причина отмены'), reasonInput]),
      el('div', { class: 'form-actions' }, [confirmButton, el('button', { type: 'button', class: 'btn btn-ghost', onclick: () => modal.close() }, 'Назад')]),
    ]);

    const modal = openModal({ title: 'Отмена заявки', content });
  }

  statusControl = createApplicationStatusControl({
    statuses: references.applicationStatuses || [],
    currentStatus: currentApplication.status,
    onChange: changeStatus,
  });

  const header = el('div', { class: 'section-header' }, [
    el('h1', {}, [`Заявка № ${currentApplication.number} `, statusBadge(currentApplication.status)]),
    el('span', { class: 'row-actions' }, [
      el('a', { href: `/applications/${id}/edit`, class: 'btn btn-ghost' }, 'Изменить'),
      el('button', { type: 'button', class: 'btn btn-ghost', onclick: handleArchive }, 'Архивировать'),
    ]),
  ]);

  const mainSection = el('section', {}, [
    el('h2', {}, 'Основное'),
    renderFieldList([
      ['Менеджер', managerName],
      ['Плательщик', payerName],
      ['Туроператор', tourOperator?.name],
      ['Номер заявки туроператора', currentApplication.tourOperatorReference],
      ['Канал привлечения', channelName],
      ['Направление', [currentApplication.country, currentApplication.city, currentApplication.resort, currentApplication.hotel].filter(Boolean).join(', ')],
      ['Даты', `${formatDate(currentApplication.departDate) || '—'} – ${formatDate(currentApplication.returnDate) || '—'}`],
      ['Взрослых / детей', `${currentApplication.adults ?? '—'} / ${currentApplication.children ?? '—'}`],
      ['Стоимость', formatMoney(currentApplication.priceTotal, currentApplication.currency)],
      ['Заметка', currentApplication.note],
      ...(currentApplication.status === 'cancelled' ? [['Причина отмены', currentApplication.cancelReason]] : []),
    ]),
  ]);

  // Туристы -------------------------------------------------------------
  const touristsList = el('ul', { class: 'link-list' });

  function renderTouristsList() {
    const tourists = currentApplication.tourists || [];
    touristsList.replaceChildren(
      ...tourists.map((t) =>
        el('li', {}, [
          el('a', { href: `/tourists/${t.touristId}` }, t.fullName || t.touristId),
          t.role === 'customer' ? ' (заказчик)' : '',
          t.role !== 'customer'
            ? el('button', { type: 'button', class: 'btn btn-ghost', onclick: () => removeTourist(t.touristId) }, 'Убрать')
            : null,
        ]),
      ),
    );
  }
  renderTouristsList();

  async function removeTourist(touristId) {
    const remaining = (currentApplication.tourists || []).filter((t) => t.touristId !== touristId).map((t) => t.touristId);
    try {
      const result = await applicationsApi.setTourists(id, remaining);
      currentApplication = { ...currentApplication, tourists: result.tourists };
      toast.success('Турист убран из заявки');
      renderTouristsList();
    } catch (err) {
      toast.error((err instanceof ApiError && err.message) || 'Не удалось изменить состав туристов');
    }
  }

  const addTouristSearch = createSearchSelect({
    placeholder: 'Добавить туриста…',
    search: (q) => touristsApi.list({ q, limit: 10 }).then((r) => r.items.map((t) => ({ id: t.id, label: touristFullName(t) }))),
    onSelect: async (item) => {
      if (!item) return;
      const current = (currentApplication.tourists || []).map((t) => t.touristId);
      if (current.includes(item.id)) {
        addTouristSearch.clear();
        return;
      }
      try {
        const result = await applicationsApi.setTourists(id, [...current, item.id]);
        currentApplication = { ...currentApplication, tourists: result.tourists };
        toast.success('Турист добавлен');
        renderTouristsList();
      } catch (err) {
        toast.error((err instanceof ApiError && err.message) || 'Не удалось добавить туриста');
      } finally {
        addTouristSearch.clear();
      }
    },
  });

  const touristsSection = el('section', {}, [el('h2', {}, 'Туристы'), touristsList, addTouristSearch.element]);

  const financeSection = renderApplicationFinancePanel({
    application: currentApplication,
    payer,
    tourOperator,
    references,
    onChanged: rerender,
  });

  const deadlinesSection = renderDeadlinesPanel(id, references.deadlineKinds || []);

  const historySection = el('section', {}, [
    el('h2', {}, 'История изменений'),
    historyResult.items.length === 0
      ? el('p', { class: 'placeholder-page' }, 'Пока нет записей')
      : el(
          'ul',
          { class: 'history-list' },
          historyResult.items.map((entry) => el('li', {}, `${formatDateTime(entry.createdAt)} — ${entry.actorLabel || 'система'}: ${entry.summary || entry.action}`)),
        ),
  ]);

  container.replaceChildren(
    el('div', { class: 'page detail-page' }, [header, statusControl.element, mainSection, financeSection, touristsSection, deadlinesSection, historySection]),
  );
}
