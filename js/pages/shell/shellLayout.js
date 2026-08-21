import { el } from '../../lib/dom.js';
import { logout as apiLogout } from '../../api/auth.js';
import { getSession, subscribeSession } from '../../state/session.js';
import { createIcon } from '../../ui/icon.js';

const NAV_ITEMS = [
  { href: '/', label: 'Напоминания', icon: 'bell' },
  { href: '/tourists', label: 'Туристы', icon: 'tourist' },
  { href: '/applications', label: 'Заявки', icon: 'application' },
  { href: '/finance', label: 'Финансы', icon: 'wallet' },
  { href: '/analytics', label: 'Аналитика', icon: 'analytics' },
  { href: '/partners', label: 'Партнёры', icon: 'partners' },
  { href: '/tour-operators', label: 'Туроператоры', icon: 'plane' },
  { href: '/payers', label: 'Плательщики', icon: 'card' },
  { href: '/acquisition-channels', label: 'Каналы привлечения', icon: 'channel' },
  { href: '/users', label: 'Пользователи', icon: 'users' },
];

// Рендерит постоянный каркас (шапка + нав) и возвращает <main>, в который
// роутер монтирует текущую страницу.
export function renderShell(container, { onLogout } = {}) {
  const navId = 'main-navigation';
  const nav = el(
    'nav',
    { class: 'shell-nav', id: navId, 'aria-label': 'Основная навигация' },
    NAV_ITEMS.map((item) =>
      el('a', { href: item.href, class: 'shell-nav-link' }, [createIcon(item.icon), el('span', {}, item.label)]),
    ),
  );

  const navBackdrop = el('div', {
    class: 'shell-nav-backdrop',
    'aria-hidden': 'true',
    onclick: () => setNavOpen(false),
  });

  const menuButton = el(
    'button',
    {
      type: 'button',
      class: 'shell-menu-button',
      'aria-label': 'Открыть меню',
      'aria-controls': navId,
      'aria-expanded': 'false',
      onclick: () => setNavOpen(!shell.classList.contains('shell--nav-open')),
    },
    [el('span', { 'aria-hidden': 'true' }, '☰')],
  );

  const session = getSession();
  const userLabel = el('span', { class: 'shell-user' }, session?.user?.fullName || session?.user?.email || '');
  const agencyName = session?.agency?.name || '';
  const agencyLabel = el('span', { class: 'shell-agency', title: agencyName }, agencyName);
  const unsubscribeSession = subscribeSession((nextSession) => {
    userLabel.textContent = nextSession?.user?.fullName || nextSession?.user?.email || '';
    const nextAgencyName = nextSession?.agency?.name || '';
    agencyLabel.textContent = nextAgencyName;
    agencyLabel.title = nextAgencyName;
  });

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
    menuButton,
    el('div', { class: 'shell-context' }, [el('div', { class: 'shell-brand' }, 'Trip-Pip'), agencyLabel]),
    el('div', { class: 'shell-header-spacer' }),
    userLabel,
    logoutButton,
  ]);

  const main = el('main', { class: 'shell-main' });
  const shell = el('div', { class: 'shell' }, [header, nav, navBackdrop, main]);

  function setNavOpen(open) {
    shell.classList.toggle('shell--nav-open', open);
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    if (open) nav.querySelector('a')?.focus();
  }

  nav.addEventListener('click', (event) => {
    if (event.target.closest('a')) setNavOpen(false);
  });
  shell.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') setNavOpen(false);
  });

  container.replaceChildren(shell);
  updateActiveNav(nav);

  // Роутер вызывает refreshNav() после каждого перехода (см. app.js), т.к.
  // навигация внутри приложения идёт через pushState, а не popstate.
  return {
    outlet: main,
    refreshNav: () => {
      setNavOpen(false);
      updateActiveNav(nav);
    },
    cleanup: unsubscribeSession,
  };
}

function updateActiveNav(nav) {
  const path = window.location.pathname;
  for (const link of nav.querySelectorAll('a')) {
    const href = link.getAttribute('href');
    const isActive = href === '/' ? path === '/' : path === href || path.startsWith(`${href}/`);
    link.classList.toggle('active', isActive);
  }
}
