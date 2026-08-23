import { el } from '../../lib/dom.js';
import * as touristsApi from '../../api/tourists.js';
import { touristFullName } from './touristFields.js';
import { formatDate, formatDateTime, formatPhone } from '../../lib/format.js';
import { confirmDialog } from '../../ui/confirmDialog.js';
import { toast } from '../../ui/toast.js';
import { ApiError } from '../../api/client.js';
import { goTo } from '../../state/nav.js';

function renderFieldList(items) {
  return el(
    'dl',
    { class: 'detail-list' },
    items.flatMap(([label, value]) => [el('dt', {}, label), el('dd', {}, value || '—')]),
  );
}

const GENDER_LABELS = { male: 'Мужской', female: 'Женский' };

function documentByKind(tourist, kind) {
  return (tourist.documents || []).find((document) => document.kind === kind) || {};
}

export async function touristDetailPage(container, params) {
  const { id } = params;
  const tourist = await touristsApi.get(id);

  const [applicationsResult, historyResult] = await Promise.all([
    touristsApi.applications(id, { limit: 10 }).catch(() => ({ items: [] })),
    touristsApi.history(id, { limit: 20 }).catch(() => ({ items: [] })),
  ]);

  async function handleArchive() {
    const confirmed = await confirmDialog({
      title: 'Архивировать?',
      message: `Точно архивировать «${touristFullName(tourist)}»?`,
      confirmLabel: 'Архивировать',
      danger: true,
    });
    if (!confirmed) return;

    try {
      await touristsApi.archive(id);
      toast.success('Турист архивирован');
      goTo('/tourists');
    } catch (err) {
      toast.error((err instanceof ApiError && err.message) || 'Не удалось архивировать');
    }
  }

  const header = el('div', { class: 'section-header' }, [
    el('h1', {}, touristFullName(tourist)),
    el('span', { class: 'row-actions' }, [
      el('a', { href: `/tourists/${id}/edit`, class: 'btn btn-ghost' }, 'Изменить'),
      el('button', { type: 'button', class: 'btn btn-ghost', onclick: handleArchive }, 'Архивировать'),
    ]),
  ]);

  const mainSection = el('section', {}, [
    el('h2', {}, 'Основное'),
    renderFieldList([
      ['Дата рождения', formatDate(tourist.birthDate)],
      ['Пол', GENDER_LABELS[tourist.gender] || ''],
      ['Телефон', formatPhone(tourist.phone)],
      ['Email', tourist.email],
      ['Заметка', tourist.note],
    ]),
  ]);

  const passport = documentByKind(tourist, 'rf_passport');
  const passportSection = el('section', {}, [
    el('h2', {}, 'Паспорт РФ'),
    renderFieldList([
      ['Серия', passport.series],
      ['Номер', passport.number],
      ['Кем выдан', passport.issuedBy],
      ['Дата выдачи', formatDate(passport.issueDate)],
      ['Код подразделения', passport.divisionCode],
    ]),
  ]);

  const intlPassport = documentByKind(tourist, 'intl_passport');
  const intlPassportSection = el('section', {}, [
    el('h2', {}, 'Загранпаспорт'),
    renderFieldList([
      ['Номер', intlPassport.number],
      ['Фамилия латиницей', intlPassport.lastName],
      ['Имя латиницей', intlPassport.firstName],
      ['Кем выдан', intlPassport.issuedBy],
      ['Дата выдачи', formatDate(intlPassport.issueDate)],
      ['Срок действия', formatDate(intlPassport.expiryDate)],
    ]),
  ]);

  const birthCertificate = documentByKind(tourist, 'birth_certificate');
  const birthCertificateSection = el('section', {}, [
    el('h2', {}, 'Свидетельство о рождении'),
    renderFieldList([
      ['Серия', birthCertificate.series],
      ['Номер', birthCertificate.number],
      ['Кем выдано', birthCertificate.issuedBy],
      ['Дата выдачи', formatDate(birthCertificate.issueDate)],
    ]),
  ]);

  const applicationsSection = el('section', {}, [
    el('h2', {}, 'Заявки'),
    applicationsResult.items.length === 0
      ? el('p', { class: 'placeholder-page' }, 'Заявок пока нет')
      : el(
          'ul',
          { class: 'link-list' },
          applicationsResult.items.map((app) =>
            el('li', {}, el('a', { href: `/applications/${app.id}` }, `№${app.number} — ${[app.country, app.resort].filter(Boolean).join(', ') || 'без направления'}`)),
          ),
        ),
  ]);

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
    el('div', { class: 'page detail-page' }, [
      header,
      mainSection,
      passportSection,
      intlPassportSection,
      birthCertificateSection,
      applicationsSection,
      historySection,
    ]),
  );
}
