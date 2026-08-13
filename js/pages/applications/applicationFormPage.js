import { el } from '../../lib/dom.js';
import { createForm } from '../../ui/form.js';
import { createSearchSelect } from '../../ui/searchSelect.js';
import { toast } from '../../ui/toast.js';
import { applyFormApiError } from '../../lib/apiErrors.js';
import { sanitizeForApi } from '../../lib/payload.js';
import { goTo } from '../../state/nav.js';
import * as applicationsApi from '../../api/applications.js';
import * as touristsApi from '../../api/tourists.js';
import { touristFullName, loadChannelOptions } from '../tourists/touristFields.js';
import { applicationFieldsFactory, loadManagerOptions, emptyApplicationFormValues, applicationToFormValues } from './applicationFields.js';

// Виртуальные UI-поля (подписи для search-select), которых нет в
// ApplicationInput — сервер отклонит их как неизвестные, decodeJSON строгий.
const LABEL_KEYS = ['customerTouristLabel', 'payerLabel', 'tourOperatorLabel'];

export function newApplicationPage(container) {
  return renderApplicationForm(container, { mode: 'create' });
}

export function editApplicationPage(container, params) {
  return renderApplicationForm(container, { mode: 'edit', id: params.id });
}

async function renderApplicationForm(container, { mode, id }) {
  const [channelOptions, managerOptions] = await Promise.all([loadChannelOptions().catch(() => []), loadManagerOptions().catch(() => [])]);

  let application = null;
  let initialValues = emptyApplicationFormValues;
  let version;
  const companions = []; // {id, label} — только для create; сервер сам добавляет заказчика

  if (mode === 'edit') {
    application = await applicationsApi.get(id);
    version = application.version;
    initialValues = await applicationToFormValues(application);
  }

  const fields = applicationFieldsFactory({ channelOptions, managerOptions });
  const cancelHref = mode === 'edit' ? `/applications/${id}` : '/applications';

  const form = createForm({
    fields,
    initialValues,
    submitLabel: mode === 'edit' ? 'Сохранить' : 'Создать',
    onCancel: () => goTo(cancelHref),
    onSubmit: async (values) => {
      const input = sanitizeForApi(fields, values);
      for (const key of LABEL_KEYS) delete input[key];

      try {
        if (mode === 'edit') {
          const updated = await applicationsApi.update(id, input, version);
          toast.success('Сохранено');
          goTo(`/applications/${updated.id}`);
        } else {
          const created = await applicationsApi.create({ ...input, touristIds: companions.map((c) => c.id) });
          toast.success('Заявка создана');
          goTo(`/applications/${created.id}`);
        }
      } catch (err) {
        applyFormApiError(form, err, 'Не удалось сохранить заявку');
      }
    },
  });

  if (mode === 'create') {
    const companionsList = el('ul', { class: 'link-list' });

    function renderCompanions() {
      companionsList.replaceChildren(
        ...companions.map((c, index) =>
          el('li', {}, [
            `${c.label} `,
            el(
              'button',
              {
                type: 'button',
                class: 'btn btn-ghost',
                onclick: () => {
                  companions.splice(index, 1);
                  renderCompanions();
                },
              },
              'Убрать',
            ),
          ]),
        ),
      );
    }
    renderCompanions();

    const addSearch = createSearchSelect({
      placeholder: 'Добавить туриста-спутника…',
      search: (q) => touristsApi.list({ q, limit: 10 }).then((r) => r.items.map((t) => ({ id: t.id, label: touristFullName(t) }))),
      onSelect: (item) => {
        if (!item) return;
        if (!companions.some((c) => c.id === item.id)) {
          companions.push(item);
          renderCompanions();
        }
        addSearch.clear();
      },
    });

    const companionsSection = el('div', { class: 'field' }, [
      el('label', {}, 'Спутники (кроме заказчика)'),
      addSearch.element,
      companionsList,
    ]);

    form.element.insertBefore(companionsSection, form.element.lastElementChild);
  }

  const header = el('h1', {}, mode === 'edit' ? `Заявка № ${application.number}` : 'Новая заявка');
  container.replaceChildren(el('div', { class: 'page' }, [header, form.element]));
}
