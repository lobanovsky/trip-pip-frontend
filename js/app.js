import { getSession as fetchSession } from './api/auth.js';
import { get as fetchAgency } from './api/agency.js';
import { getSession, setSession, clearSession, updateCurrentAgency } from './state/session.js';
import { onUnauthenticated, onGlobalError, ApiError } from './api/client.js';
import { createRouter } from './router.js';
import { renderLoginPage } from './pages/login/loginPage.js';
import { renderRegisterPage } from './pages/login/registerPage.js';
import { renderVerifyEmailPage } from './pages/login/verifyEmailPage.js';
import { authenticatedLandingPath, isPublicAuthPath } from './pages/login/authLogic.js';
import { renderShell } from './pages/shell/shellLayout.js';
import { toast } from './ui/toast.js';
import { renderReferenceCrudPage } from './pages/referenceCrud/referenceCrudPage.js';
import { partnersConfig, tourOperatorsConfig, payersConfig, acquisitionChannelsConfig } from './pages/referenceCrud/referenceCrudConfigs.js';
import { touristsListPage } from './pages/tourists/touristsListPage.js';
import { newTouristPage, editTouristPage } from './pages/tourists/touristFormPage.js';
import { touristDetailPage } from './pages/tourists/touristDetailPage.js';
import { applicationsListPage } from './pages/applications/applicationsListPage.js';
import { newApplicationPage, editApplicationPage } from './pages/applications/applicationFormPage.js';
import { applicationDetailPage } from './pages/applications/applicationDetailPage.js';
import { usersListPage } from './pages/users/usersListPage.js';
import { remindersPage } from './pages/dashboard/remindersPage.js';
import { transactionsPage } from './pages/finance/transactionsPage.js';
import { revenuePage } from './pages/finance/revenuePage.js';
import { analyticsPage } from './pages/analytics/analyticsPage.js';
import { setNavigate } from './state/nav.js';

const appRoot = document.getElementById('app');

const routes = [
  { pattern: '/', mount: remindersPage },
  { pattern: '/tourists', mount: touristsListPage },
  // /new и /:id/edit должны идти раньше /:id — роутер отдаёт первый
  // совпавший маршрут, иначе id="new" попал бы в touristDetailPage.
  { pattern: '/tourists/new', mount: newTouristPage },
  { pattern: '/tourists/:id/edit', mount: editTouristPage },
  { pattern: '/tourists/:id', mount: touristDetailPage },
  { pattern: '/applications', mount: applicationsListPage },
  { pattern: '/applications/new', mount: newApplicationPage },
  { pattern: '/applications/:id/edit', mount: editApplicationPage },
  { pattern: '/applications/:id', mount: applicationDetailPage },
  { pattern: '/finance/revenue', mount: revenuePage },
  { pattern: '/finance', mount: transactionsPage },
  { pattern: '/analytics', mount: analyticsPage },
  { pattern: '/partners', mount: renderReferenceCrudPage(partnersConfig) },
  { pattern: '/tour-operators', mount: renderReferenceCrudPage(tourOperatorsConfig) },
  { pattern: '/payers', mount: renderReferenceCrudPage(payersConfig) },
  { pattern: '/acquisition-channels', mount: renderReferenceCrudPage(acquisitionChannelsConfig) },
  { pattern: '/users', mount: usersListPage },
];

let router = null;
let shellCleanup = null;

function notifyGlobalError(error) {
  console.error('[trip-pip]', error);
  toast.error(error.message || 'Произошла ошибка. Повторите попытку позже.');
}

onGlobalError(notifyGlobalError);

function stopRouter() {
  if (router) {
    router.stop();
    router = null;
  }
}

function stopShell() {
  if (shellCleanup) {
    shellCleanup();
    shellCleanup = null;
  }
}

function completeAuthentication(session) {
  const landingPath = authenticatedLandingPath(window.location.pathname);
  if (landingPath !== window.location.pathname) {
    window.history.replaceState(null, '', landingPath);
  }
  showShell(session);
}

function showAuth() {
  stopRouter();
  stopShell();
  const authRoutes = [
    { pattern: '/login', mount: (container) => renderLoginPage(container, { onSuccess: completeAuthentication }) },
    { pattern: '/register', mount: renderRegisterPage },
    {
      pattern: '/verify-email',
      mount: (container, params, query) => renderVerifyEmailPage(container, params, query, { onSuccess: completeAuthentication }),
    },
  ];

  router = createRouter(authRoutes, appRoot);
  router.notFound((container) => renderLoginPage(container, { onSuccess: completeAuthentication }));
  setNavigate(router.navigate);
  router.start();
}

function showShell(session) {
  stopRouter();
  stopShell();
  setSession(session);
  const { outlet, refreshNav, cleanup } = renderShell(appRoot, { onLogout: handleLoggedOut });
  shellCleanup = cleanup;
  router = createRouter(routes, outlet, { afterRender: refreshNav });
  setNavigate(router.navigate);
  router.start();

  // Название уже есть в сессии, поэтому оболочка открывается сразу. Полная
  // запись агентства догружается в фоне и обновляет тот же session-state.
  fetchAgency().then(updateCurrentAgency).catch(() => {
    // Сетевые/серверные ошибки показывает общий обработчик API. При ошибке
    // продолжаем использовать название из session-response.
  });
}

function handleLoggedOut() {
  clearSession();
  showAuth();
}

// Срабатывает на любой 401 unauthenticated, включая истёкшую сессию
// посреди работы. Во время самой формы логина getSession() ещё пуст, так
// что неверный пароль не запускает этот путь — им занимается loginPage.js.
onUnauthenticated(() => {
  if (getSession()) handleLoggedOut();
});

async function bootstrap() {
  if (isPublicAuthPath(window.location.pathname)) {
    showAuth();
    return;
  }

  try {
    const session = await fetchSession();
    showShell(session);
  } catch (err) {
    if (!(err instanceof ApiError && err.status === 401)) {
      notifyGlobalError(err);
    }
    showAuth();
  }
}

bootstrap();
