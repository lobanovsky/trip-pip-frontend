import * as applicationsApi from '../../api/applications.js';
import * as payersApi from '../../api/payers.js';
import * as tourOperatorsApi from '../../api/tourOperators.js';
import { shortId } from '../../lib/finance.js';

export function payerLabel(payer) {
  return payer?.companyName || payer?.individualName || payer?.name || null;
}

export function applicationLabel(application) {
  if (!application) return null;
  const destination = [application.country, application.resort].filter(Boolean).join(', ');
  return `№${application.number}${destination ? ` — ${destination}` : ''}`;
}

export function createFinanceLabelResolver({ applications = [], payers = [], tourOperators = [] } = {}) {
  const applicationCache = new Map(applications.filter(Boolean).map((item) => [item.id, applicationLabel(item)]));
  const payerCache = new Map(payers.filter(Boolean).map((item) => [item.id, payerLabel(item)]));
  const operatorCache = new Map(tourOperators.filter(Boolean).map((item) => [item.id, item.name]));

  async function resolve(cache, id, load, label) {
    if (!id) return '—';
    if (!cache.has(id)) {
      const value = await load(id).then(label).catch(() => null);
      cache.set(id, value || shortId(id));
    }
    return cache.get(id);
  }

  return {
    application: (id) => resolve(applicationCache, id, applicationsApi.get, applicationLabel),
    payer: (id) => resolve(payerCache, id, payersApi.get, payerLabel),
    tourOperator: (id) => resolve(operatorCache, id, tourOperatorsApi.get, (item) => item.name),
  };
}

export async function enrichTransactions(items, resolver) {
  return Promise.all(
    items.map(async (transaction) => ({
      ...transaction,
      applicationLabel: await resolver.application(transaction.applicationId),
      counterpartyLabel: transaction.payerId
        ? await resolver.payer(transaction.payerId)
        : await resolver.tourOperator(transaction.tourOperatorId),
    })),
  );
}
