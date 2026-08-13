import { client } from './client.js';

// {applicationStatuses, statusTransitions, deadlineKinds, payerKinds,
//  partnerKinds, genders, touristSortOptions, applicationSortFields}
export function getReferences() {
  return client.get('/references');
}
