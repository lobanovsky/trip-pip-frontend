import { el } from '../../lib/dom.js';
import { login } from '../../api/auth.js';
import { ApiError } from '../../api/client.js';

export function renderLoginPage(container, { onSuccess } = {}) {
  let submitting = false;

  const emailInput = el('input', { type: 'email', name: 'email', id: 'login-email', required: true, autocomplete: 'username' });
  const passwordInput = el('input', { type: 'password', name: 'password', id: 'login-password', required: true, autocomplete: 'current-password' });
  const errorBanner = el('div', { class: 'form-error', role: 'alert' });
  errorBanner.hidden = true;
  const submitButton = el('button', { type: 'submit', class: 'btn btn-primary' }, 'Войти');

  function setError(message) {
    errorBanner.hidden = !message;
    errorBanner.textContent = message || '';
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting) return;

    submitting = true;
    submitButton.disabled = true;
    setError(null);

    try {
      const session = await login(emailInput.value.trim(), passwordInput.value);
      onSuccess?.(session);
    } catch (err) {
      if (err instanceof ApiError && err.code === 'rate_limited') {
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
    submitButton,
  ]);

  const page = el('div', { class: 'login-page' }, form);
  container.replaceChildren(page);
  emailInput.focus();
}
