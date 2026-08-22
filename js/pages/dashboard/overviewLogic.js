import { sumMoney } from '../../lib/finance.js';

export const ACTIVE_APPLICATION_FILTERS = {
  status: 'inquiry,selection,approval,booked,preparation',
  limit: 1,
  offset: 0,
};

export const RECENT_APPLICATION_FILTERS = {
  sort: '-createdAt',
  limit: 5,
  offset: 0,
};

export function yearlyAgencyIncome(periods) {
  return sumMoney((periods || []).map((period) => period.agencyIncome));
}
