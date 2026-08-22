import { el } from '../../lib/dom.js';
import { createForm } from '../../ui/form.js';
import { createSearchSelect } from '../../ui/searchSelect.js';
import { toast } from '../../ui/toast.js';
import { applyFormApiError } from '../../lib/apiErrors.js';
import { sanitizeForApi } from '../../lib/payload.js';
import { goTo } from '../../state/nav.js';
import * as applicationsApi from '../../api/applications.js';
import * as countriesApi from '../../api/countries.js';
import * as touristsApi from '../../api/tourists.js';
import { touristFullName, loadChannelOptions } from '../tourists/touristFields.js';
import {
  APPLICATION_FORM_SECTIONS,
  applicationFieldsFactory,
  loadManagerOptions,
  countryOptionsForApplication,
  emptyApplicationFormValues,
  applicationToFormValues,
  normalizeApplicationInput,
} from './applicationFields.js';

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
  const applicationPromise = mode === 'edit' ? applicationsApi.get(id) : Promise.resolve(null);
  const [channelOptions, managerOptions, countriesResult, application] = await Promise.all([
    loadChannelOptions().catch(() => []),
    loadManagerOptions().catch(() => []),
    countriesApi.list(),
    applicationPromise,
  ]);

  let initialValues = emptyApplicationFormValues;
  let version;
  let pageTitle = 'Новая заявка';
  const companions = []; // {id, label} — только для create; сервер сам добавляет заказчика

  if (mode === 'edit') {
    version = application.version;
    initialValues = await applicationToFormValues(application);
    pageTitle = `Заявка № ${application.number}`;
  }

  const countryOptions = countryOptionsForApplication(countriesResult.items || [], application?.countryCode || '');
  const fields = applicationFieldsFactory({ channelOptions, managerOptions, countryOptions });
  const cancelHref = mode === 'edit' ? `/applications/${id}` : '/applications';

  let companionsSection = null;
  if (mode === 'create') {
    const companionsList = el('ul', { class: 'link-list' });

    function renderCompanions() {
      companionsList.replaceChildren(
        ...companions.map((companion, index) =>
          el('li', {}, [
            `${companion.label} `,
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

    const addSearch = createSearchSelect({
      placeholder: 'Добавить туриста-спутника…',
      search: (q) => touristsApi.list({ q, limit: 10 }).then((r) => r.items.map((tourist) => ({ id: tourist.id, label: touristFullName(tourist) }))),
      onSelect: (item) => {
        if (!item) return;
        if (!companions.some((companion) => companion.id === item.id)) {
          companions.push(item);
          renderCompanions();
        }
        addSearch.clear();
      },
    });

    companionsSection = el('div', { class: 'field application-companions' }, [
      el('label', {}, 'Спутники (кроме заказчика)'),
      addSearch.element,
      companionsList,
    ]);
  }

  const form = createForm({
    fields,
    sections: APPLICATION_FORM_SECTIONS,
    sectionContent: companionsSection ? { participants: companionsSection } : {},
    initialValues,
    submitLabel: mode === 'edit' ? 'Сохранить' : 'Создать',
    onCancel: () => goTo(cancelHref),
    onSubmit: async (values) => {
      const input = normalizeApplicationInput(sanitizeForApi(fields, values));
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

  const header = el('h1', {}, pageTitle);
  container.replaceChildren(el('div', { class: 'page' }, [header, form.element]));
}
