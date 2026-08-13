// Лёгкая клиентская валидация — только чтобы не отправлять заведомо пустые
// формы. Сервер остаётся источником истины и проверяет всё заново; его
// ответы validation_failed.fields всегда могут переопределить эти сообщения
// (см. ui/form.js#setFieldErrors).

export function isRequired(value) {
  if (value === undefined || value === null) return false;
  if (typeof value === 'string') return value.trim().length > 0;
  return true;
}

export function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export function hasMinLength(value, min) {
  return typeof value === 'string' && value.length >= min;
}

export function isValidDate(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

export function validateFieldDef(def, value) {
  if (def.required && def.type !== 'checkbox' && !isRequired(value)) {
    return 'Обязательное поле';
  }
  if (!isRequired(value)) return null;

  if (def.type === 'email' && !isValidEmail(value)) {
    return 'Некорректный email';
  }
  if (def.minLength && !hasMinLength(value, def.minLength)) {
    return `Минимум ${def.minLength} символов`;
  }
  if (def.type === 'date' && !isValidDate(value)) {
    return 'Некорректная дата';
  }

  return null;
}
