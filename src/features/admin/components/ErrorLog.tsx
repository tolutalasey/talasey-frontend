import { AlertIcon, EmptyState, staffStyles as styles } from '@/features/staff';
import type { ErrorEntry } from '../types';
import log from './ErrorLog.module.css';

const AREA_LABEL: Record<ErrorEntry['area'], string> = {
  admin: 'Admin',
  shop: 'Shop',
  server: 'Server',
};

const when = (iso: string) =>
  new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/London',
  }).format(new Date(iso));

const browserOf = (agent: string | null) => {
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

export function ErrorLog({ errors }: { errors: ErrorEntry[] }) {
  if (errors.length === 0) {
    return (
      <section className={styles.panel}>
        <EmptyState icon={<AlertIcon />} title="No problems logged">
          When someone runs into a problem on the shop or in the admin, it shows here.
        </EmptyState>
      </section>
    );
  }
  return (
    <ol className={log.list}>
      {errors.map((error) => (
        <li key={error.id} className={log.entry}>
          <div className={log.head}>
            <span className={log.area} data-area={error.area}>
              {AREA_LABEL[error.area]}
            </span>
            <strong className={log.message}>{error.message}</strong>
            <time className={log.time} dateTime={error.createdAt}>
              {when(error.createdAt)}
            </time>
          </div>
          <p className={log.facts}>
            {[
              error.page,
              error.staffName,
              browserOf(error.userAgent),
              error.digest && `Code ${error.digest}`,
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
          {error.detail && (
            <details className={log.detail}>
              <summary>Details</summary>
              <pre>{error.detail}</pre>
            </details>
          )}
        </li>
      ))}
    </ol>
  );
}
