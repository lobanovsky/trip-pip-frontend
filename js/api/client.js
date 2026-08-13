import { config } from '../config.js';

// Единственное место в приложении, которое знает про fetch, базовый путь
// /api, cookie-сессию и конверт ошибок бэкенда. Доменные модули в js/api/*
// вызывают только client.* и ничего не знают о HTTP.

export class ApiError extends Error {
  constructor({ status, code, message, fields, requestId }) {
    super(message || 'Ошибка запроса');
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fields = fields || {};
    this.requestId = requestId;
  }
}

// Коды, которые сервер намеренно возвращает в общем виде и которые каждая
// страница обрабатывает по-своему (поля формы, конфликт версии, "не найдено").
const PAGE_HANDLED_STATUSES = new Set([400, 404, 409, 422]);

let unauthenticatedHandler = null;
export function onUnauthenticated(handler) {
  unauthenticatedHandler = handler;
}

let globalErrorHandler = null;
export function onGlobalError(handler) {
  globalErrorHandler = handler;
}

export function buildQueryString(params) {
  if (!params) return '';
  const usp = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    usp.set(key, String(value));
  }
  const qs = usp.toString();
  return qs ? `?${qs}` : '';
}

async function toApiError(response) {
  let data = null;
  try {
    data = await response.json();
  } catch {
    // тело не JSON (например, пустое) — используем то, что есть
  }

  if (data && data.error) {
    return new ApiError({
      status: response.status,
      code: data.error.code,
      message: data.error.message,
      fields: data.error.fields,
      requestId: data.error.requestId,
    });
  }

  return new ApiError({ status: response.status, code: 'unknown_error', message: response.statusText });
}

function isGlobalError(error) {
  if (error.status === 0) return true; // сеть недоступна
  if (error.status >= 500) return true;
  return error.code === 'rate_limited' || error.code === 'database_unavailable';
}

export async function request(method, path, { query, body, signal } = {}) {
  const url = `${config.apiBase}${path}${buildQueryString(query)}`;
  const headers = {};
  let payload;

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(url, { method, headers, body: payload, credentials: 'include', signal });
  } catch (err) {
    if (err && err.name === 'AbortError') throw err;
    const networkError = new ApiError({ status: 0, code: 'network_error', message: 'Не удалось связаться с сервером' });
    if (globalErrorHandler) globalErrorHandler(networkError);
    throw networkError;
  }

  if (response.ok) {
    if (response.status === 204) return null;
    const text = await response.text();
    return text ? JSON.parse(text) : null;
  }

  const error = await toApiError(response);

  if (error.status === 401 && error.code === 'unauthenticated') {
    if (unauthenticatedHandler) unauthenticatedHandler();
  } else if (isGlobalError(error) && !PAGE_HANDLED_STATUSES.has(error.status)) {
    if (globalErrorHandler) globalErrorHandler(error);
  }

  throw error;
}

export const client = {
  get: (path, opts) => request('GET', path, opts),
  post: (path, body, opts) => request('POST', path, { ...opts, body }),
  patch: (path, body, opts) => request('PATCH', path, { ...opts, body }),
  put: (path, body, opts) => request('PUT', path, { ...opts, body }),
  delete: (path, opts) => request('DELETE', path, opts),
};
