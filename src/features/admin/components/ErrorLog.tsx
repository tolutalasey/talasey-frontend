import NextLink from 'next/link';
import { AlertIcon, EmptyState, staffStyles as styles } from '@/features/staff';
import type { ErrorGroupEntry, ErrorHitEntry } from '../types';
import log from './ErrorLog.module.css';

export const AREA_LABEL: Record<ErrorGroupEntry['area'], string> = {
  admin: 'Admin',
  shop: 'Shop',
  server: 'Server',
};

export const STATUS_LABEL: Record<ErrorGroupEntry['status'], string> = {
  new: 'New',
  fixed: 'Fixed',
  ignored: 'Ignored',
};

export const when = (iso: string) =>
  new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/London',
  }).format(new Date(iso));

export const browserOf = (agent: string | null) => {
  if (!agent) return null;
  const browser = /Edg\//.test(agent)
    ? 'Edge'
    : /Chrome\//.test(agent)
      ? 'Chrome'
      : /Safari\//.test(agent)
        ? 'Safari'
        : /Firefox\//.test(agent)
          ? 'Firefox'
          : 'Another browser';
  const system = /Windows/.test(agent)
    ? 'Windows'
    : /iPhone|iPad/.test(agent)
      ? 'iPhone or iPad'
      : /Mac OS X/.test(agent)
        ? 'Mac'
        : /Android/.test(agent)
          ? 'Android'
          : null;
  return system ? `${browser} on ${system}` : browser;
};

export const referenceOf = (hit: ErrorHitEntry) =>
  hit.requestId ? hit.requestId.replace(/-/g, '').slice(0, 6).toUpperCase() : null;

const times = (count: number) => (count === 1 ? 'once' : `${count} times`);
const people = (count: number) => (count === 1 ? '1 person' : `${count} people`);

export function ErrorLog({ groups, searched }: { groups: ErrorGroupEntry[]; searched: boolean }) {
  if (groups.length === 0) {
    return (
      <section className={styles.panel}>
        <EmptyState icon={<AlertIcon />} title={searched ? 'Nothing matches' : 'No problems here'}>
          {searched
            ? 'Try part of the message, the page, or the Ref someone sent you.'
            : 'When someone runs into a problem on the shop, in the admin or on the server, it shows here once, however often it happens.'}
        </EmptyState>
      </section>
    );
  }
  return (
    <ol className={log.list}>
      {groups.map((group) => (
        <li key={group.id} className={log.entry}>
          <div className={log.head}>
            <span className={log.area} data-area={group.area}>
              {AREA_LABEL[group.area]}
            </span>
            <NextLink href={`/admin/errors/${group.id}/`} className={log.message}>
              {group.title}
            </NextLink>
            <span className={log.status} data-status={group.status}>
              {STATUS_LABEL[group.status]}
            </span>
          </div>
          <p className={log.facts}>
            {[
              group.page,
              `Seen ${times(group.count)}`,
              people(group.people),
              `last ${when(group.lastSeenAt)}`,
              group.fixedBy && `${STATUS_LABEL[group.status]} by ${group.fixedBy}`,
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
        </li>
      ))}
    </ol>
  );
}

export function ErrorHits({ hits }: { hits: ErrorHitEntry[] }) {
  return (
    <ol className={log.list}>
      {hits.map((hit) => (
        <li key={hit.id} className={log.entry}>
          <div className={log.head}>
            <strong className={log.message}>{hit.staffName ?? 'Visitor'}</strong>
            <time className={log.time} dateTime={hit.createdAt}>
              {when(hit.createdAt)}
            </time>
          </div>
          <p className={log.facts}>
            {[hit.page, browserOf(hit.userAgent), referenceOf(hit) && `Ref ${referenceOf(hit)}`]
              .filter(Boolean)
              .join(' · ')}
          </p>
          {hit.trail.length > 0 && (
            <details className={log.detail}>
              <summary>What they did before</summary>
              <ol className={log.trail}>
                {hit.trail.map((step, index) => (
                  <li key={index}>{step}</li>
                ))}
              </ol>
            </details>
          )}
          {(hit.detail || hit.message) && (
            <details className={log.detail}>
              <summary>Technical details</summary>
              <pre>{[hit.message, hit.detail].filter(Boolean).join('\n\n')}</pre>
            </details>
          )}
        </li>
      ))}
    </ol>
  );
}
