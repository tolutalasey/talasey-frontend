'use client';

import NextLink from 'next/link';
import { useState, type ReactNode } from 'react';
import { usePick } from './PickContext';
import styles from './EditorStudio.module.css';

type Tab = 'sections' | 'publishing';

interface Props {
  back: { href: string; label: string };
  title: string;
  status: string;
  actions: ReactNode;
  preview: ReactNode;
  fields: ReactNode;
  publishing: ReactNode;
  // Shown above the fields while the draft can't be published, with what to fix.
  problems: ReactNode;
}

// The page being edited fills the left, beside the menu; the form sits on the right. "Edit on
// the page" puts the form away so the words can be typed straight into the page.
export function EditorStudio({
  back,
  title,
  status,
  actions,
  preview,
  fields,
  publishing,
  problems,
}: Props) {
  const pick = usePick();
  const onPage = pick?.onPage ?? false;
  const [tab, setTab] = useState<Tab>('sections');

  return (
    <div className={styles.studio} data-on-page={onPage || undefined}>
      <div className={styles.bar}>
        <NextLink href={back.href} className={styles.back}>
          ‹ {back.label}
        </NextLink>
        <h1 className={styles.title}>{title}</h1>
        <span className={styles.status}>{status}</span>
        <span className={styles.spacer} />
        <button
          type="button"
          className={styles.mode}
          aria-pressed={onPage}
          onClick={() => pick?.setOnPage(!onPage)}
        >
          {onPage ? 'Show the panel' : 'Edit on the page'}
        </button>
        {actions}
      </div>

      {onPage && (
        <p className={styles.hint} role="status">
          Click any words on the page and type. Buttons and links also say where they go. Photos
          open in the panel.
        </p>
      )}

      <div className={styles.body}>
        <div className={styles.preview}>{preview}</div>
        <aside className={styles.panel} aria-label="Edit this page">
          <div role="tablist" className={styles.tabs}>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'sections'}
              onClick={() => setTab('sections')}
            >
              Sections
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'publishing'}
              onClick={() => setTab('publishing')}
            >
              Publishing and history
            </button>
          </div>
          <div role="tabpanel" hidden={tab !== 'sections'} className={styles.tabPanel}>
            {problems}
            {fields}
          </div>
          <div role="tabpanel" hidden={tab !== 'publishing'} className={styles.tabPanel}>
            {publishing}
          </div>
        </aside>
      </div>
    </div>
  );
}
