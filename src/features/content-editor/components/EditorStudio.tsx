'use client';

import NextLink from 'next/link';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ScreenLayout, useFormState } from '@/features/staff/client';
import { usePick } from './PickContext';
import styles from './EditorStudio.module.css';

export interface StudioTab {
  id: string;
  label: string;
}

interface Props {
  back: { href: string; label: string };
  title: string;
  status: string;
  // The editing form, so unsaved typing shows in the header straight away.
  formId?: string;
  actions?: ReactNode;
  preview: ReactNode;
  // The panel's parts, each marked with data-tab="<id>" for the tab it belongs to. Parts with no
  // data-tab show under every tab.
  tabs: StudioTab[];
  children: ReactNode;
}

const TAB = '[data-tab]';

// The page being edited fills the left, beside the menu; the form sits on the right. "Edit on
// the page" puts the form away so the words can be typed straight into the page.
export function EditorStudio({
  back,
  title,
  status,
  formId,
  actions,
  preview,
  tabs,
  children,
}: Props) {
  const { dirty } = useFormState(formId ?? '');
  const pick = usePick();
  const onPage = pick?.onPage ?? false;
  const pickedPath = pick?.picked?.path ?? null;
  const panel = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState(tabs[0]?.id ?? '');

  useEffect(() => {
    panel.current?.querySelectorAll<HTMLElement>(TAB).forEach((part) => {
      part.toggleAttribute('data-off', part.dataset.tab !== tab);
    });
  }, [tab]);

  // Something clicked on the page opens the tab holding its field.
  useEffect(() => {
    if (!pickedPath || !panel.current) return;
    const field = panel.current.querySelector<HTMLElement>(
      `[data-field="${CSS.escape(pickedPath)}"], [name="${CSS.escape(pickedPath)}"]`,
    );
    const part = field?.closest<HTMLElement>(TAB);
    if (part?.dataset.tab) setTab(part.dataset.tab);
    requestAnimationFrame(() => {
      field?.scrollIntoView({ block: 'center' });
      const input = field?.matches('input, textarea, select')
        ? field
        : field?.querySelector<HTMLElement>('input:not([type=hidden]), textarea, select');
      input?.focus({ preventScroll: true });
    });
  }, [pickedPath]);

  return (
    <div className={styles.studio} data-studio="" data-on-page={onPage || undefined}>
      <ScreenLayout layout="studio" />
      <ScreenLayout layout="ownHeader" />
      <div className={styles.bar}>
        <NextLink href={back.href} className={styles.back}>
          ‹ {back.label}
        </NextLink>
        <h1 className={styles.title}>{title}</h1>
        <span className={styles.status}>{dirty ? 'Unsaved changes' : status}</span>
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
        <aside className={styles.panel} aria-label="Edit">
          <div role="tablist" className={styles.tabs}>
            {tabs.map((each) => (
              <button
                key={each.id}
                type="button"
                role="tab"
                aria-selected={tab === each.id}
                onClick={() => setTab(each.id)}
              >
                {each.label}
              </button>
            ))}
          </div>
          <div ref={panel} role="tabpanel" className={styles.tabPanel}>
            {children}
          </div>
        </aside>
      </div>
    </div>
  );
}
