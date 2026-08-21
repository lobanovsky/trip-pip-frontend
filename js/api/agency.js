import { client } from './client.js';

export function get() {
  return client.get('/agency');
}
