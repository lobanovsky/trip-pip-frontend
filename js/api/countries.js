import { client } from './client.js';

export function list() {
  return client.get('/countries');
}
