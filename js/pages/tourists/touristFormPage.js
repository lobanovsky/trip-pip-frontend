import { el } from '../../lib/dom.js';
import { createForm } from '../../ui/form.js';
import { toast } from '../../ui/toast.js';
import { applyFormApiError } from '../../lib/apiErrors.js';
import { ApiError } from '../../api/client.js';
import { goTo } from '../../state/nav.js';
import * as touristsApi from '../../api/tourists.js';
import * as partnersApi from '../../api/partners.js';
import {
  TOURIST_FORM_SECTIONS,
  touristFullName,
  loadChannelOptions,
  touristFieldsFactory,
  touristToFormValues,
  touristValuesToInput,
  mapTouristDocumentErrors,
  emptyTouristFormValues,
} from './touristFields.js';

export function newTouristPage(container) {
  return renderTouristForm(container, { mode: 'create' });
}

export function editTouristPage(container, params) {
  return renderTouristForm(container, { mode: 'edit', id: params.id });
}

async function resolveReferrerLabels(tourist) {
  if (tourist.referrerPartnerId) {
    try {
      const partner = await partnersApi.get(tourist.referrerPartnerId);
      return { referrerPartnerLabel: partner.name };
    } catch {
      return {};
    }
  }
  if (tourist.referrerTouristId) {
    try {
      const referrer = await touristsApi.get(tourist.referrerTouristId);
      return { referrerTouristLabel: touristFullName(referrer) };
    } catch {
      return {};
    }
  }
  return {};
}

async function renderTouristForm(container, { mode, id }) {
  const channelOptions = await loadChannelOptions().catch(() => []);

  let tourist = null;
  let initialValues = emptyTouristFormValues;
  let version;

  if (mode === 'edit') {
    tourist = await touristsApi.get(id);
    version = tourist.version;
    const labels = await resolveReferrerLabels(tourist);
    initialValues = touristToFormValues(tourist, labels);
  }

  const cancelHref = mode === 'edit' ? `/tourists/${id}` : '/tourists';

  const form = createForm({
    fields: touristFieldsFactory(channelOptions),
    sections: TOURIST_FORM_SECTIONS,
    initialValues,
    watch: ['referrerType'],
    submitLabel: mode === 'edit' ? 'Сохранить' : 'Создать',
    onCancel: () => goTo(cancelHref),
    onSubmit: async (values) => {
      const input = touristValuesToInput(values);
      try {
        if (mode === 'edit') {
          const updated = await touristsApi.update(id, input, version);
          toast.success('Сохранено');
          goTo(`/tourists/${updated.id}`);
        } else {
          const created = await touristsApi.create(input);
          toast.success('Турист создан');
          goTo(`/tourists/${created.id}`);
        }
      } catch (err) {
        if (err instanceof ApiError && err.code === 'validation_failed') {
          form.setFieldErrors(mapTouristDocumentErrors(err.fields, input.documents));
          return;
        }
        applyFormApiError(form, err, 'Не удалось сохранить туриста');
      }
    },
  });

  const header = el('h1', {}, mode === 'edit' ? `Редактирование: ${touristFullName(tourist)}` : 'Новый турист');
  container.replaceChildren(el('div', { class: 'page' }, [header, form.element]));
}
