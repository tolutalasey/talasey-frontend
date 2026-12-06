'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { FollowedLink } from './PickPanel';
import { usePick } from './PickContext';
import styles from './SectionPanel.module.css';

interface Section {
  index: number;
  name: string;
  hideBox: HTMLInputElement | null;
  hidden: boolean;
}

const GROUP = '[data-section-group]';
const HIDE_BOX = '[data-kind=boolean][data-field^="data.hide"] input[type=checkbox]';

function sectionsIn(root: HTMLElement): Section[] {
  return [...root.querySelectorAll<HTMLElement>(GROUP)].map((group) => {
    const hideBox = group.querySelector<HTMLInputElement>(HIDE_BOX);
    return {
      index: Number(group.dataset.sectionGroup),
      name: group.dataset.sectionName ?? '',
      hideBox,
      hidden: hideBox?.checked ?? false,
    };
  });
}

const number = (index: number) => String(index + 1).padStart(2, '0');

// The form beside the page: a list of the page's sections, each opening on its own fields. A
// part clicked on the page opens its section with that field ready to type in.
// version changes when the fields are drawn again from a save, so the open section stays open.
export function SectionPanel({ children, version }: { children: ReactNode; version?: string }) {
  const root = useRef<HTMLDivElement>(null);
  const pick = usePick();
  const [sections, setSections] = useState<Section[]>([]);
  const open = pick?.openSection ?? null;
  const setOpen = pick?.setOpenSection;
  const pickedPath = pick?.picked?.path ?? null;

  const refresh = useCallback(() => {
    if (root.current) setSections(sectionsIn(root.current));
  }, []);

  useLayoutEffect(refresh, [refresh, version]);

  useEffect(() => {
    const element = root.current;
    element?.addEventListener('change', refresh);
    return () => element?.removeEventListener('change', refresh);
  }, [refresh]);

  useEffect(() => {
    if (!pickedPath || !root.current) return;
    const field = root.current.querySelector<HTMLElement>(
      `[data-field="${CSS.escape(pickedPath)}"]`,
    );
    const group = field?.closest<HTMLElement>(GROUP);
    if (group) setOpen?.(Number(group.dataset.sectionGroup));
    requestAnimationFrame(() => {
      field?.scrollIntoView({ block: 'center' });
      field
        ?.querySelector<HTMLElement>('input:not([type=hidden]), textarea, select')
        ?.focus({ preventScroll: true });
      field?.setAttribute('data-flash', '');
      setTimeout(() => field?.removeAttribute('data-flash'), 1200);
    });
  }, [pickedPath, setOpen]);

  useLayoutEffect(() => {
    root.current?.querySelectorAll<HTMLElement>(GROUP).forEach((group) => {
      group.toggleAttribute('data-closed', Number(group.dataset.sectionGroup) !== open);
    });
  }, [open, sections]);

  const grouped = sections.length > 0;
  const current = sections.find((section) => section.index === open);

  return (
    <div
      ref={root}
      className={styles.panel}
      data-grouped={grouped || undefined}
      data-open={grouped && current ? '' : undefined}
    >
      {pick?.followed ? (
        <div className={styles.note}>
          <FollowedLink path={pick.followed} />
        </div>
      ) : pick?.missed ? (
        <p className={styles.note}>
          That part comes from the products, the menu or the site settings, not this page.
        </p>
      ) : null}

      {grouped && !current && (
        <ol className={styles.list} aria-label="Sections of this page">
          {sections.map((section) => (
            <li
              key={section.index}
              className={styles.row}
              data-hidden={section.hidden || undefined}
            >
              <button
                type="button"
                className={styles.open}
                onClick={() => setOpen?.(section.index)}
              >
                <span className={styles.number}>{number(section.index)}</span>
                <span className={styles.name}>{section.name}</span>
              </button>
              {section.hideBox && (
                <button
                  type="button"
                  className={styles.toggle}
                  aria-pressed={!section.hidden}
                  aria-label={`${section.name}: ${section.hidden ? 'hidden, show it' : 'shown, hide it'}`}
                  onClick={() => {
                    section.hideBox?.click();
                    requestAnimationFrame(refresh);
                  }}
                >
                  {section.hidden ? 'Hidden' : 'Shown'}
                </button>
              )}
            </li>
          ))}
        </ol>
      )}

      {grouped && current && (
        <div className={styles.head}>
          <button type="button" className={styles.back} onClick={() => setOpen?.(null)}>
            ‹ All sections
          </button>
          <p className={styles.title}>
            <span className={styles.number}>{number(current.index)}</span> {current.name}
            {current.hidden && <span className={styles.hiddenTag}>Hidden</span>}
          </p>
        </div>
      )}

      <div className={styles.fields}>{children}</div>
    </div>
  );
}
