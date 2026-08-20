import { el } from '../../lib/dom.js';
import { login, resendVerification } from '../../api/auth.js';
import { ApiError } from '../../api/client.js';

export function renderLoginPage(container, { onSuccess } = {}) {
  let submitting = false;

  const emailInput = el('input', { type: 'email', name: 'email', id: 'login-email', required: true, autocomplete: 'username' });
  const passwordInput = el('input', { type: 'password', name: 'password', id: 'login-password', required: true, autocomplete: 'current-password' });
  const errorBanner = el('div', { class: 'form-error', role: 'alert' });
  errorBanner.hidden = true;
  const resendStatus = el('div', { class: 'form-success', role: 'status' });
  resendStatus.hidden = true;
  const resendButton = el('button', { type: 'button', class: 'btn btn-ghost' }, 'Отправить письмо повторно');
  const resendAction = el('div', { class: 'auth-inline-action' }, [resendButton, resendStatus]);
  resendAction.hidden = true;
  const submitButton = el('button', { type: 'submit', class: 'btn btn-primary' }, 'Войти');

  function setError(message) {
    errorBanner.hidden = !message;
    errorBanner.textContent = message || '';
  }

  function hideResend() {
    resendAction.hidden = true;
    resendStatus.hidden = true;
    resendStatus.textContent = '';
  }

  emailInput.addEventListener('input', hideResend);
  passwordInput.addEventListener('input', hideResend);

  resendButton.addEventListener('click', async () => {
    resendButton.disabled = true;
    resendStatus.hidden = true;
    try {
      const response = await resendVerification(emailInput.value.trim());
      resendStatus.textContent = response?.message || 'Если адрес зарегистрирован и не подтверждён, письмо отправлено.';
      resendStatus.hidden = false;
    } catch (err) {
      setError((err instanceof ApiError && err.message) || 'Не удалось отправить письмо.');
    } finally {
      resendButton.disabled = false;
    }
  });

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting) return;

    submitting = true;
    submitButton.disabled = true;
    setError(null);
    hideResend();

    try {
      const session = await login(emailInput.value.trim(), passwordInput.value);
      onSuccess?.(session);
    } catch (err) {
      if (err instanceof ApiError && err.code === 'email_not_verified') {
        setError('Подтвердите email по ссылке из письма.');
        resendAction.hidden = false;
      } else if (err instanceof ApiError && err.code === 'rate_limited') {
        setError('Слишком много попыток входа. Повторите позже.');
      } else if (err instanceof ApiError && err.status === 401) {
        setError('Неверный email или пароль.');
      } else {
        setError((err && err.message) || 'Не удалось войти.');
      }
    } finally {
      submitting = false;
      submitButton.disabled = false;
    }
  }

  const form = el('form', { class: 'login-form', onsubmit: handleSubmit }, [
    el('h1', {}, 'Trip-Pip'),
    errorBanner,
    el('div', { class: 'field' }, [el('label', { for: 'login-email' }, 'Email'), emailInput]),
    el('div', { class: 'field' }, [el('label', { for: 'login-password' }, 'Пароль'), passwordInput]),
    resendAction,
    submitButton,
    el('p', { class: 'auth-footer' }, ['Нет аккаунта? ', el('a', { href: '/register' }, 'Зарегистрировать агентство')]),
  ]);

  const page = el('div', { class: 'login-page' }, form);
  container.replaceChildren(page);
  emailInput.focus();
}
