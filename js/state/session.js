// Текущие user/agency + подписка на изменения. Один источник правды для
// шапки, навигации и auth-гейта в app.js.

let current = null; // { user, agency } | null
const listeners = new Set();

export function getSession() {
  return current;
}

export function setSession(session) {
  current = session;
  for (const listener of listeners) listener(current);
}

export function clearSession() {
  setSession(null);
}

export function updateCurrentUser(updatedUser) {
  if (!current || current.user?.id !== updatedUser?.id) return false;
  setSession({
    ...current,
    user: { ...current.user, fullName: updatedUser.fullName },
  });
  return true;
}

export function updateCurrentAgency(updatedAgency) {
  if (!current || current.agency?.id !== updatedAgency?.id) return false;
  setSession({
    ...current,
    agency: { ...current.agency, ...updatedAgency },
  });
  return true;
}

export function subscribeSession(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
