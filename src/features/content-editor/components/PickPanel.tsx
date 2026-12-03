'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { usePick } from './PickContext';
import styles from './PickPanel.module.css';

const SHOWN = 'data-shown';

// Only the field picked on the page is shown, with the row it belongs to when it is in a list.
function revealPicked(root: HTMLElement, path: string | null) {
  root.querySelectorAll(`[${SHOWN}]`).forEach((element) => element.removeAttribute(SHOWN));
  if (!path) return;
  const field = root.querySelector<HTMLElement>(`[data-field="${CSS.escape(path)}"]`);
  if (!field) return;
  const shown = field.closest<HTMLElement>('[data-row]') ?? field;
  shown.setAttribute(SHOWN, '');
  shown.parentElement?.querySelector(':scope > [data-extra]')?.setAttribute(SHOWN, '');
  for (let parent = shown.parentElement?.closest('[data-field]'); parent;) {
    parent.setAttribute(SHOWN, '');
    parent = parent.parentElement?.closest('[data-field]');
  }
  root.scrollIntoView({ block: 'nearest' });
  field
    .querySelector<HTMLElement>('input:not([type=hidden]), textarea, select')
    ?.focus({ preventScroll: true });
}

export function PickPanel({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const pick = usePick();
  const path = pick?.picked?.path ?? null;

  useEffect(() => {
    if (root.current) revealPicked(root.current, path);
  }, [path]);

  if (!pick) return children;
  const { picked, missed, followed, showAll, setShowAll } = pick;

  return (
    <div ref={root} className={styles.panel} data-picking={showAll ? undefined : ''}>
      <div className={styles.head} aria-live="polite">
        {showAll ? (
          <p>Every part of this page.</p>
        ) : picked ? (
          <p>
            Changing <strong>{picked.label}</strong>
          </p>
        ) : followed ? (
          <FollowedLink path={followed} />
        ) : missed ? (
          <p>
            That part is not written here. It comes from the products, the menu or the site
            settings. Click a heading, some text or a photo.
          </p>
        ) : (
          <p>Click any heading, text or photo on the page to change it.</p>
        )}
        <div className={styles.actions}>
          {picked && !showAll && (
            <button type="button" className={styles.done} onClick={() => pick.pick(null)}>
              Done
            </button>
          )}
          <button type="button" onClick={() => setShowAll(!showAll)}>
            {showAll ? 'Pick on the page' : 'Show every part'}
          </button>
        </div>
      </div>
      <div className={styles.fields}>{children}</div>
    </div>
  );
}

interface EditLink {
  href: string;
  label: string;
}

// Where a clicked link goes, with the way to edit that page in a new tab so this draft stays open.
export function FollowedLink({ path }: { path: string }) {
  const [found, setFound] = useState<{ path: string; link: EditLink | null } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/staff/edit-link?path=${encodeURIComponent(path)}`, { signal: controller.signal })
      .then((response) => (response.status === 200 ? response.json() : null))
      .then((link: EditLink | null) => setFound({ path, link }))
      .catch(() => undefined);
    return () => controller.abort();
  }, [path]);

  const link = found?.path === path ? found.link : null;
  return (
    <p>
      That link goes to <strong>{path}</strong>. To change where it goes, click its words.{' '}
      {link && (
        <a href={link.href} target="_blank" rel="noreferrer">
          {link.label.replace('this', 'that')}
        </a>
      )}
      {link && ' · '}
      <a href={path} target="_blank" rel="noreferrer">
        Open it on the site
      </a>
    </p>
  );
}
