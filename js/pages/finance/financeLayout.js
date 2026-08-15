import { el } from '../../lib/dom.js';

export function renderFinanceHeader(active) {
  return [
    el('h1', {}, 'Финансы'),
    el('nav', { class: 'finance-tabs', 'aria-label': 'Финансовый учёт' }, [
      el('a', { href: '/finance', class: active === 'transactions' ? 'finance-tab active' : 'finance-tab' }, 'Операции'),
      el('a', { href: '/finance/revenue', class: active === 'revenue' ? 'finance-tab active' : 'finance-tab' }, 'Доходы'),
    ]),
  ];
}
