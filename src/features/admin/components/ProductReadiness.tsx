'use client';

import { useEffect, useState } from 'react';
import NextLink from 'next/link';
import { SaveButton, useFormState } from '@/features/staff/client';
import styles from './ProductReadiness.module.css';

export interface ActivityLine {
  id: string;
  text: string;
  at: string;
}

interface Props {
  form: string;
  photos: number;
  activity: ActivityLine[];
  logHref: string;
}

interface Item {
  label: string;
  done: boolean;
  optional?: boolean;
  field?: string;
  hint?: string;
}

const HANDLE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ROW = /^((?:variant|newVariant)\.\d+)\.title$/;

const value = (data: FormData, name: string) => {
  const entry = data.get(name);
  return typeof entry === 'string' ? entry.trim() : '';
};

function itemsOf(form: HTMLFormElement, photos: number): Item[] {
  const data = new FormData(form);
  const kept = Array.from({ length: photos }).filter(
    (_, index) => data.get(`image.${index}.remove`) !== 'on',
  ).length;
  const chosen = data.get('newPhoto');
  const photoCount = kept + (chosen instanceof File && chosen.size > 0 ? 1 : 0);
  const rows = [...data.keys()]
    .map((key) => ROW.exec(key)?.[1])
    .filter((prefix): prefix is string => Boolean(prefix))
    .filter((prefix) => data.get(`${prefix}.remove`) !== 'on')
    .filter(
      (prefix) =>
        prefix.startsWith('variant') ||
        ['title', 'sku', 'price'].some((name) => value(data, `${prefix}.${name}`)),
    );
  const unpriced = rows.filter((prefix) => !value(data, `${prefix}.price`));
  const firstUnpriced = unpriced[0];
  return [
    { label: 'Name', done: Boolean(value(data, 'title')), field: 'title' },
    { label: 'Web address', done: HANDLE.test(value(data, 'handle')), field: 'handle' },
    { label: 'Category', done: Boolean(value(data, 'categoryId')), field: 'categoryId' },
    { label: 'Main photo', done: photoCount > 0, field: 'newPhoto' },
    {
      label: 'Every option has a price',
      done: rows.length > 0 && unpriced.length === 0,
      field: firstUnpriced ? `${firstUnpriced}.price` : undefined,
      hint:
        rows.length === 0
          ? 'Add an option to sell'
          : unpriced.length === 1 && firstUnpriced
            ? `${value(data, `${firstUnpriced}.title`) || 'The new option'} has none yet`
            : unpriced.length > 1
              ? `${unpriced.length} options have none yet`
              : undefined,
    },
    {
      label: 'A description',
      done: Boolean(value(data, 'description')),
      optional: true,
      field: 'description',
    },
  ];
}

const focusField = (form: string, name?: string) => {
  if (!name) return;
  const field = document.querySelector<HTMLElement>(
    `[form="${form}"][name="${name}"], #${form} [name="${name}"]`,
  );
  field?.focus({ preventScroll: true });
  field?.scrollIntoView({ block: 'center', behavior: 'smooth' });
};

// The product editor's side panel: what the product still needs before it sells well, the
// problems to fix before saving, the Save button and the latest changes.
export function ProductReadiness({ form, photos, activity, logHref }: Props) {
  const { problems, saves } = useFormState(form);
  const [items, setItems] = useState<Item[]>([]);

  useEffect(() => {
    const element = document.getElementById(form);
    if (!(element instanceof HTMLFormElement)) return;
    const update = () => setItems(itemsOf(element, photos));
    const timer = window.setTimeout(update, 0);
    // After a save the fields are drawn again from what was saved, so they are read again then.
    const redrawn = new MutationObserver(update);
    redrawn.observe(element, { childList: true, subtree: true });
    element.addEventListener('input', update);
    element.addEventListener('change', update);
    return () => {
      window.clearTimeout(timer);
      redrawn.disconnect();
      element.removeEventListener('input', update);
      element.removeEventListener('change', update);
    };
  }, [form, photos, saves]);

  const needed = items.filter((item) => !item.optional);
  const done = needed.filter((item) => item.done).length;
  const fixes = [
    ...Object.entries(problems.fields).map(([field, text]) => ({ field, text })),
    ...problems.general.map((text) => ({ field: undefined, text })),
  ];

  return (
    <div className={styles.stack}>
      <section className={styles.panel} aria-labelledby="ready-title">
        <div className={styles.head}>
          <h2 id="ready-title" className={styles.title}>
            Ready for the shop
          </h2>
          {needed.length > 0 && (
            <span className={styles.count}>
              {done} of {needed.length}
            </span>
          )}
        </div>
        <div className={styles.bar} aria-hidden="true">
          <span style={{ width: `${needed.length ? (done / needed.length) * 100 : 0}%` }} />
        </div>

        {fixes.length > 0 && (
          <div className={styles.fixes} tabIndex={-1} role="alert" data-problems-for={form}>
            <strong>
              {fixes.length === 1 ? 'Fix this to save' : `Fix these ${fixes.length} to save`}
            </strong>
            <ul>
              {fixes.map((fix) => (
                <li key={`${fix.field ?? ''}${fix.text}`}>
                  {fix.field ? (
                    <a
                      href={`#${fix.field}`}
                      onClick={(event) => {
                        event.preventDefault();
                        focusField(form, fix.field);
                      }}
                    >
                      {fix.text}
                    </a>
                  ) : (
                    fix.text
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}

        <ul className={styles.items}>
          {items.map((item) => (
            <li
              key={item.label}
              data-state={item.done ? 'done' : item.optional ? 'optional' : 'todo'}
            >
              <Mark state={item.done ? 'done' : item.optional ? 'optional' : 'todo'} />
              <span className={styles.itemText}>
                {item.done || !item.field ? (
                  <span>{item.optional ? `${item.label} (optional)` : item.label}</span>
                ) : (
                  <a
                    href={`#${item.field}`}
                    onClick={(event) => {
                      event.preventDefault();
                      focusField(form, item.field);
                    }}
                  >
                    {item.optional ? `${item.label} (optional)` : item.label}
                  </a>
                )}
                {!item.done && item.hint && <span className={styles.hint}>{item.hint}</span>}
              </span>
            </li>
          ))}
        </ul>

        <SaveButton form={form} label="Save product" editsExisting />
        <p className={styles.note}>
          {done === needed.length
            ? 'Everything the shop needs is here.'
            : 'You can save at any time. Items not ticked show as gaps on the shop.'}
        </p>
      </section>

      {activity.length > 0 && (
        <section className={styles.panel} aria-labelledby="activity-title">
          <h2 id="activity-title" className={styles.label}>
            Activity
          </h2>
          <dl className={styles.activity}>
            {activity.map((line) => (
              <div key={line.id}>
                <dt>{line.text}</dt>
                <dd>{line.at}</dd>
              </div>
            ))}
          </dl>
          <NextLink href={logHref} className={styles.more}>
            Full change log
          </NextLink>
        </section>
      )}
    </div>
  );
}

function Mark({ state }: { state: 'done' | 'todo' | 'optional' }) {
  if (state === 'done') {
    return (
      <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" className={styles.mark}>
        <circle cx="10" cy="10" r="9" fill="var(--color-success)" />
        <path d="M6 10.5l2.5 2.5L14 7.5" fill="none" stroke="#fff" strokeWidth="1.8" />
      </svg>
    );
  }
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" className={styles.mark}>
      <circle
        cx="10"
        cy="10"
        r="8.25"
        fill="none"
        stroke={state === 'todo' ? 'var(--color-brand600)' : '#b9b1ac'}
        strokeWidth="1.5"
      />
    </svg>
  );
}
