import { verifyEmail } from '../../api/auth.js';
import { ApiError } from '../../api/client.js';
import { el } from '../../lib/dom.js';
import { createResendVerificationForm } from './resendVerificationForm.js';
import { verificationToken } from './authLogic.js';

export async function renderVerifyEmailPage(container, _params, query, { onSuccess } = {}) {
  const loadingCard = el('div', { class: 'login-form auth-card' }, [
    el('h1', {}, 'Подтверждение email'),
    el('p', { class: 'auth-description', role: 'status' }, 'Проверяем ссылку…'),
  ]);
  container.replaceChildren(el('div', { class: 'login-page' }, loadingCard));

  const token = verificationToken(query);
  if (!token) {
    renderVerificationError(container, 'В ссылке нет токена подтверждения.');
    return;
  }

  try {
    const session = await verifyEmail(token);
    onSuccess?.(session);
  } catch (err) {
    const message = err instanceof ApiError ? err.message : 'Не удалось подтвердить email.';
    renderVerificationError(container, message);
  }
}

function renderVerificationError(container, message) {
  const card = el('div', { class: 'login-form auth-card' }, [
    el('h1', {}, 'Ссылка не сработала'),
    el('div', { class: 'form-error', role: 'alert' }, message),
    el('p', { class: 'auth-description' }, 'Запросите новую ссылку. Ответ будет одинаковым для любого адреса.'),
    createResendVerificationForm(),
    el('p', { class: 'auth-footer' }, el('a', { href: '/login' }, 'Вернуться ко входу')),
  ]);
  container.replaceChildren(el('div', { class: 'login-page' }, card));
}
