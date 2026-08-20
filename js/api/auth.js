import { client } from './client.js';

export function login(email, password) {
  return client.post('/auth/login', { email, password });
}

export function register(input) {
  return client.post('/auth/register', input);
}

export function verifyEmail(token) {
  return client.post('/auth/verify-email', { token });
}

export function resendVerification(email) {
  return client.post('/auth/resend-verification', { email });
}

export function logout() {
  return client.post('/auth/logout');
}

export function getSession() {
  return client.get('/auth/session');
}
