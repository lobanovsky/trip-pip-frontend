import { client } from './client.js';

// {applicationStatuses, statusTransitions, deadlineKinds, payerKinds,
//  partnerKinds, transactionKinds, paymentMethods, applicationPaymentStatuses,
//  genders, touristSortOptions, applicationSortFields}
export function getReferences() {
  return client.get('/references');
}
