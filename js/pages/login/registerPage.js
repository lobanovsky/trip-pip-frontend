import { register } from '../../api/auth.js';
import { el } from '../../lib/dom.js';
import { emailField, passwordField, textField } from '../../lib/fields.js';
import { applyFormApiError } from '../../lib/apiErrors.js';
import { createForm } from '../../ui/form.js';
import { createResendVerificationForm } from './resendVerificationForm.js';
import { registrationInput, registrationPasswordError } from './authLogic.js';

export const REGISTRATION_FIELDS = [
  textField('agencyName', 'Название агентства', { required: true, maxLength: 200, autocomplete: 'organization' }),
  textField('fullName', 'Ваше имя', { required: true, autocomplete: 'name' }),
  emailField('email', 'Email', { required: true, autocomplete: 'email' }),
  passwordField('password', 'Пароль', {
    required: true,
    minLength: 12,
    autocomplete: 'new-password',
    help: 'Не менее 12 символов',
  }),
  passwordField('passwordConfirmation', 'Повторите пароль', { required: true, minLength: 12, autocomplete: 'new-password' }),
];

export function renderRegisterPage(container) {
  let form;
  form = createForm({
    fields: REGISTRATION_FIELDS,
    initialValues: { agencyName: '', fullName: '', email: '', password: '', passwordConfirmation: '' },
    submitLabel: 'Зарегистрироваться',
    onSubmit: async (values) => {
      const passwordError = registrationPasswordError(values.password, values.passwordConfirmation);
      if (passwordError) {
        form.setFieldErrors({ passwordConfirmation: passwordError });
        return;
      }

      try {
        const input = registrationInput(values);
        const response = await register(input);
        renderVerificationPending(container, input.email, response?.message);
      } catch (err) {
        applyFormApiError(form, err, 'Не удалось зарегистрировать агентство');
      }
    },
  });

  form.element.classList.add('login-form', 'auth-form');
  form.element.prepend(
    el('h1', {}, 'Регистрация агентства'),
    el('p', { class: 'auth-description' }, 'Создайте аккаунт владельца. После регистрации нужно будет подтвердить email.'),
  );
  form.element.append(el('p', { class: 'auth-footer' }, ['Уже есть аккаунт? ', el('a', { href: '/login' }, 'Войти')]));

  container.replaceChildren(el('div', { class: 'login-page' }, form.element));
}

function renderVerificationPending(container, email, serverMessage) {
  const card = el('div', { class: 'login-form auth-card' }, [
    el('h1', {}, 'Проверьте почту'),
    el('div', { class: 'form-success', role: 'status' }, serverMessage || 'Мы отправили ссылку для подтверждения.'),
    el('p', { class: 'auth-description' }, [`Письмо отправлено на ${email}. `, 'Ссылка действует 24 часа.']),
    el('h2', { class: 'auth-subtitle' }, 'Письмо не пришло?'),
    createResendVerificationForm({ initialEmail: email }),
    el('p', { class: 'auth-footer' }, el('a', { href: '/login' }, 'Вернуться ко входу')),
  ]);
  container.replaceChildren(el('div', { class: 'login-page' }, card));
}
