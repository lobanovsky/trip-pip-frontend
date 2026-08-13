import { el } from '../lib/dom.js';

// Асинхронный поиск-подстановка: текстовое поле с debounce, вызывающее
// search(query) -> Promise<Array<{id, label}>>, и списком результатов. Хранит
// выбранный id, а не текст — используется там, где форме нужен ID связанной
// записи (турист-рекомендатель, партнёр-рекомендатель, привязка туриста к
// заявке/плательщику), но нет смысла тянуть в select все записи агентства.
export function createSearchSelect({ search, onSelect, placeholder = 'Начните вводить…', initialLabel = '' }) {
  const input = el('input', { type: 'text', placeholder, autocomplete: 'off' });
  input.value = initialLabel;

  const clearButton = el('button', { type: 'button', class: 'search-select-clear', 'aria-label': 'Очистить', onclick: clear }, '×');
  clearButton.hidden = !initialLabel;

  const results = el('div', { class: 'search-select-results' });
  results.hidden = true;

  const wrapper = el('div', { class: 'search-select' }, [el('div', { class: 'search-select-row' }, [input, clearButton]), results]);

  let debounce;

  function clear() {
    input.value = '';
    clearButton.hidden = true;
    results.replaceChildren();
    results.hidden = true;
    onSelect?.(null);
    input.focus();
  }

  input.addEventListener('input', () => {
    clearButton.hidden = true;
    clearTimeout(debounce);
    const q = input.value.trim();
    if (!q) {
      results.replaceChildren();
      results.hidden = true;
      onSelect?.(null);
      return;
    }
    debounce = setTimeout(async () => {
      const items = await search(q);
      renderResults(items);
    }, 250);
  });

  function renderResults(items) {
    if (items.length === 0) {
      results.replaceChildren(el('div', { class: 'search-select-empty' }, 'Ничего не найдено'));
      results.hidden = false;
      return;
    }
    results.replaceChildren(
      ...items.map((item) => el('button', { type: 'button', class: 'search-select-item', onclick: () => choose(item) }, item.label)),
    );
    results.hidden = false;
  }

  function choose(item) {
    input.value = item.label;
    clearButton.hidden = false;
    results.replaceChildren();
    results.hidden = true;
    onSelect?.(item);
  }

  document.addEventListener('click', (event) => {
    if (!wrapper.contains(event.target)) results.hidden = true;
  });

  return { element: wrapper, clear };
}
