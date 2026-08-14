// Лёгкие фильтры ввода в реальном времени для полей с фиксированным
// форматом на бэкенде (см. internal/store/validate.go) — неверный символ
// отсекается сразу, а не после отправки формы.

function applyMask(input, transform) {
  input.addEventListener('input', () => {
    const before = input.value;
    const caretBefore = input.selectionStart;
    const after = transform(before);
    if (after === before) return;
    const removed = before.length - after.length;
    const caretAfter = Math.max(0, caretBefore - removed);
    input.value = after;
    input.setSelectionRange(caretAfter, caretAfter);
  });
}

export function applyDigitsMask(input) {
  applyMask(input, (value) => value.replace(/\D/g, ''));
}

export function applyDivisionCodeMask(input) {
  applyMask(input, (value) => {
    const digits = value.replace(/\D/g, '').slice(0, 6);
    return digits.length > 3 ? `${digits.slice(0, 3)}-${digits.slice(3)}` : digits;
  });
}

export function applyLatinUpperMask(input) {
  applyMask(input, (value) => value.toUpperCase().replace(/[^A-Z '-]/g, ''));
}
