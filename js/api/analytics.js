import { client } from './client.js';

export function getApplicationsReport(filters) {
  return client.get('/reports/applications', { query: filters });
}

export function getDirectionsReport(filters) {
  return client.get('/reports/directions', { query: filters });
}

export function getTourOperatorsReport(filters) {
  return client.get('/reports/tour-operators', { query: filters });
}

export function getChannelsReport(filters) {
  return client.get('/reports/channels', { query: filters });
}

export function getRepeatCustomersReport(filters) {
  return client.get('/reports/repeat-customers', { query: filters });
}
