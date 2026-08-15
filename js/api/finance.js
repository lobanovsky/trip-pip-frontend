import { client } from './client.js';

export function listApplicationTransactions(applicationId) {
  return client.get(`/applications/${applicationId}/transactions`);
}

export function createTransaction(applicationId, input) {
  return client.post(`/applications/${applicationId}/transactions`, input);
}

export function voidTransaction(applicationId, transactionId) {
  return client.delete(`/applications/${applicationId}/transactions/${transactionId}`);
}

export function getApplicationFinance(applicationId) {
  return client.get(`/applications/${applicationId}/finance`);
}

export function listTransactions(filters = {}) {
  return client.get('/transactions', { query: filters });
}

export function getRevenueReport(filters) {
  return client.get('/reports/revenue', { query: filters });
}
