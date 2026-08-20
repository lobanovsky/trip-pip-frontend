import { resendVerification } from '../../api/auth.js';
import { ApiError } from '../../api/client.js';
import { el } from '../../lib/dom.js';
import { isValidEmail } from '../../lib/validate.js';

export function createResendVerificationForm({ initialEmail = '' } = {}) {
  let submitting = false;
  const emailInput = el('input', {
    type: 'email',
    id: 'resend-email',
    name: 'email',
    required: true,
    autocomplete: 'email',
  });
  emailInput.value = initialEmail;

  const errorBanner = el('div', { class: 'form-error', role: 'alert' });
  errorBanner.hidden = true;
  const successBanner = el('div', { class: 'form-success', role: 'status' });
  successBanner.hidden = true;
  const submitButton = el('button', { type: 'submit', class: 'btn btn-primary' }, 'Отправить письмо повторно');

  function showMessage(element, message) {
    errorBanner.hidden = true;
    successBanner.hidden = true;
    element.textContent = message;
    element.hidden = false;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting) return;

    const email = emailInput.value.trim();
    if (!isValidEmail(email)) {
      showMessage(errorBanner, 'Укажите корректный email.');
      return;
    }

    submitting = true;
    submitButton.disabled = true;
    errorBanner.hidden = true;
    successBanner.hidden = true;
    try {
      const response = await resendVerification(email);
      showMessage(successBanner, response?.message || 'Если адрес зарегистрирован и ещё не подтверждён, письмо отправлено.');
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Не удалось отправить письмо.';
      showMessage(errorBanner, message);
    } finally {
      submitting = false;
      submitButton.disabled = false;
    }
  }

  return el('form', { class: 'auth-resend-form', onsubmit: handleSubmit }, [
    el('div', { class: 'field' }, [el('label', { for: 'resend-email' }, 'Email'), emailInput]),
    errorBanner,
    successBanner,
    submitButton,
  ]);
}
