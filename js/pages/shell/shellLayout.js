import { el } from '../../lib/dom.js';
import { logout as apiLogout } from '../../api/auth.js';
import { getSession } from '../../state/session.js';

const NAV_ITEMS = [
  { href: '/', label: 'Напоминания' },
  { href: '/tourists', label: 'Туристы' },
  { href: '/applications', label: 'Заявки' },
  { href: '/partners', label: 'Партнёры' },
  { href: '/tour-operators', label: 'Туроператоры' },
  { href: '/payers', label: 'Плательщики' },
  { href: '/acquisition-channels', label: 'Каналы привлечения' },
  { href: '/users', label: 'Пользователи' },
];

// Рендерит постоянный каркас (шапка + нав) и возвращает <main>, в который
// роутер монтирует текущую страницу.
export function renderShell(container, { onLogout } = {}) {
  const nav = el(
    'nav',
    { class: 'shell-nav' },
    NAV_ITEMS.map((item) => el('a', { href: item.href, class: 'shell-nav-link' }, item.label)),
  );

  const session = getSession();
  const userLabel = el('span', { class: 'shell-user' }, session?.user?.fullName || session?.user?.email || '');

  const logoutButton = el(
    'button',
    {
      type: 'button',
      class: 'btn btn-ghost',
      onclick: async () => {
        logoutButton.disabled = true;
        try {
          await apiLogout();
        } catch {
          // даже если запрос разлогинивания не удался, выходим локально
        } finally {
          onLogout?.();
        }
      },
    },
    'Выйти',
  );

  const header = el('header', { class: 'shell-header' }, [
    el('div', { class: 'shell-brand' }, 'Trip-Pip'),
    el('div', { class: 'shell-header-spacer' }),
    userLabel,
    logoutButton,
  ]);

  const main = el('main', { class: 'shell-main' });
  const shell = el('div', { class: 'shell' }, [header, nav, main]);

  container.replaceChildren(shell);
  updateActiveNav(nav);

  // Роутер вызывает refreshNav() после каждого перехода (см. app.js), т.к.
  // навигация внутри приложения идёт через pushState, а не popstate.
  return { outlet: main, refreshNav: () => updateActiveNav(nav) };
}

function updateActiveNav(nav) {
  const path = window.location.pathname;
  for (const link of nav.querySelectorAll('a')) {
    const href = link.getAttribute('href');
    const isActive = href === '/' ? path === '/' : path === href || path.startsWith(`${href}/`);
    link.classList.toggle('active', isActive);
  }
}
