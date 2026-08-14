import { el } from '../lib/dom.js';

// Текстовый поиск с debounce для .table-toolbar — .field.field--search.
export function createSearchField({ id, label = 'Поиск', placeholder = '', onSearch, debounceMs = 300 }) {
  const input = el('input', { type: 'search', id, placeholder });
  let debounce;
  input.addEventListener('input', () => {
    clearTimeout(debounce);
    debounce = setTimeout(() => onSearch(input.value), debounceMs);
  });
  return el('div', { class: 'field field--search' }, [
    el('label', { for: id, class: 'visually-hidden' }, label),
    input,
  ]);
}

// Select с подписью слева для .table-toolbar — .field.field--inline.
export function createSelectField({ id, label, options, onChange }) {
  const select = el('select', { id }, options.map((opt) => el('option', { value: opt.value }, opt.label)));
  select.addEventListener('change', () => onChange(select.value));
  return el('div', { class: 'field field--inline' }, [el('label', { for: id }, label), select]);
}
