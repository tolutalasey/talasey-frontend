import type { ActivityLine } from './components/ProductReadiness';
import type { AuditEntry } from './types';

const ACTIONS: Record<AuditEntry['action'], string> = {
  create: 'Created',
  update: 'Saved',
  restore: 'Put back as before',
  delete: 'Deleted',
};

const LONDON = 'Europe/London';

const when = (iso: string, now: Date) => {
  const at = new Date(iso);
  const day = (date: Date) => date.toLocaleDateString('en-GB', { timeZone: LONDON });
  return day(at) === day(now)
    ? at.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: LONDON })
    : at.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: LONDON });
};

// The latest changes to something, in a line each, for a side panel.
export const activityLines = (entries: AuditEntry[], now = new Date()): ActivityLine[] =>
  entries.map((entry) => ({
    id: entry.id,
    text: `${ACTIONS[entry.action]} by ${entry.actorName.split(' ')[0] ?? entry.actorName}`,
    at: when(entry.createdAt, now),
  }));
