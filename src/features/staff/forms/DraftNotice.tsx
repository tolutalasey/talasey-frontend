'use client';

import styles from './StaffForm.module.css';

interface Props {
  savedAt: number;
  onPutBack: () => void;
  onDiscard: () => void;
}

const timeOf = (savedAt: number) =>
  new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/London',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(savedAt);

// Changes kept from before the page was closed or reloaded, offered back before anything else.
export function DraftNotice({ savedAt, onPutBack, onDiscard }: Props) {
  return (
    <div className={styles.draft} role="status">
      <p>
        <strong>You have changes that weren&rsquo;t saved</strong>
        <span>From {timeOf(savedAt)}, kept in this browser, photos included.</span>
      </p>
      <div className={styles.draftActions}>
        <button type="button" className={styles.draftButton} onClick={onPutBack}>
          Put them back
        </button>
        <button type="button" className={styles.draftLink} onClick={onDiscard}>
          Discard
        </button>
      </div>
    </div>
  );
}
