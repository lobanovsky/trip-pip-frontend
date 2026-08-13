import { ApiError } from '../api/client.js';

// Общий маппинг ApiError -> ошибки формы: validation_failed красит поля,
// version_conflict получает отдельное сообщение (кто-то другой уже сохранил
// запись), остальное падает в общий баннер формы.
export function applyFormApiError(form, err, fallbackMessage = 'Не удалось сохранить') {
  if (err instanceof ApiError && err.code === 'validation_failed') {
    form.setFieldErrors(err.fields);
    return;
  }
  if (err instanceof ApiError && err.code === 'version_conflict') {
    form.setGeneralError('Запись изменили в другом месте. Обновите страницу и повторите.');
    return;
  }
  form.setGeneralError((err instanceof ApiError && err.message) || fallbackMessage);
}
