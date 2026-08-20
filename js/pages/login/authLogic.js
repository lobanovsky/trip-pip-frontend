export const PUBLIC_AUTH_PATHS = new Set(['/login', '/register', '/verify-email']);

export function isPublicAuthPath(pathname) {
  return PUBLIC_AUTH_PATHS.has(pathname);
}

export function authenticatedLandingPath(pathname) {
  return isPublicAuthPath(pathname) ? '/' : pathname;
}

export function registrationPasswordError(password, confirmation) {
  if (password !== confirmation) return 'Пароли не совпадают';
  return null;
}

export function registrationInput(values) {
  return {
    agencyName: values.agencyName.trim(),
    fullName: values.fullName.trim(),
    email: values.email.trim().toLowerCase(),
    password: values.password,
  };
}

export function verificationToken(query = {}) {
  return typeof query.token === 'string' ? query.token.trim() : '';
}
