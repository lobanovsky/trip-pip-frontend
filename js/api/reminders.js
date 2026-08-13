import { client } from './client.js';

// {withinDays, today, expiringDocuments:[{touristId,fullName,kind,expiryDate,daysLeft,phone}],
//  upcomingDeadlines:[{id,applicationId,kind,dueDate,note,completedAt,...,applicationNumber,daysLeft}]}
export function getReminders(withinDays) {
  return client.get('/reminders', { query: { withinDays } });
}
