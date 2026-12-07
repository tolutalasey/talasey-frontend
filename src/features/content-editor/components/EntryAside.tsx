'use client';

import { ReadyChecklist, useLiveForm, valueOf } from '@/features/staff/client';
import { fieldPath, type Field } from '../fields';
import styles from './EntryAside.module.css';

interface Props {
  form: string;
  fields: Field[];
  required: string[];
}

const TITLES = ['title', 'name', 'h1', 'heading'];
const SUMMARIES = ['excerpt', 'summary', 'intro', 'description'];
const CHECKED: Field['kind'][] = ['text', 'textarea', 'date', 'select', 'list', 'image', 'file'];

const day = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

const dateText = (value: string) => {
  const date = new Date(`${value}T12:00:00Z`);
  return Number.isNaN(date.getTime()) ? '' : day.format(date);
};

const fieldBox = (form: HTMLFormElement | null, name: string) =>
  form?.querySelector<HTMLElement>(`[data-field="${fieldPath('data', name)}"]`) ?? null;

// A photo counts once one is chosen in its picker or one is already there.
const photoOf = (form: HTMLFormElement | null, name: string) =>
  fieldBox(form, name)?.querySelector<HTMLImageElement>('img')?.src ?? '';

const filled = (form: HTMLFormElement | null, field: Field) =>
  field.kind === 'image' || field.kind === 'file'
    ? Boolean(photoOf(form, field.name) || valueOf(form, `${fieldPath('data', field.name)}.src`))
    : Boolean(valueOf(form, fieldPath('data', field.name)));

// Beside a new entry: how it will show in lists, and what it still needs before publishing.
export function EntryAside({ form: id, fields, required }: Props) {
  const form = useLiveForm(id);
  const top = fields.filter((field) => CHECKED.includes(field.kind));
  const named = (names: string[], kinds: Field['kind'][]) =>
    names
      .map((name) => top.find((field) => field.name === name && kinds.includes(field.kind)))
      .find(Boolean);
  const titleField = named(TITLES, ['text']);
  const summaryField = named(SUMMARIES, ['textarea', 'text']);
  const photoField = top.find((field) => field.kind === 'image');
  const dateField = top.find((field) => field.kind === 'date');
  const tagField = top.find((field) => field.kind === 'list' || field.kind === 'select');

  const read = (field?: Field) => (field ? valueOf(form, fieldPath('data', field.name)) : '');
  const title = read(titleField);
  const summary = read(summaryField);
  const photo = photoField ? photoOf(form, photoField.name) : '';
  const eyebrow = [read(tagField).split('\n')[0], dateField && dateText(read(dateField))]
    .filter(Boolean)
    .join(' · ');

  const items = [
    ...top
      .filter((field) => required.includes(field.name))
      .map((field) => ({ label: field.label, done: filled(form, field) })),
    ...top
      .filter((field) => field.kind === 'image' && !required.includes(field.name))
      .map((field) => ({ label: field.label, done: filled(form, field), optional: true })),
  ];

  return (
    <>
      {titleField && (summaryField || photoField) && (
        <section className={styles.card} aria-label="How it shows in lists">
          <div className={styles.photo}>
            {photo ? (
              // eslint-disable-next-line @next/next/no-img-element -- staff preview, never on the shop
              <img src={photo} alt="" />
            ) : (
              <span>{photoField?.label ?? 'Photo'}</span>
            )}
          </div>
          <div className={styles.words}>
            {eyebrow && <span className={styles.eyebrow}>{eyebrow}</span>}
            <span className={styles.title}>
              {title || `Your ${titleField.label.toLowerCase()}`}
            </span>
            {summaryField && (
              <span className={styles.summary}>
                {summary || `The ${summaryField.label.toLowerCase()} shows here`}
              </span>
            )}
          </div>
          <span className={styles.caption}>How it shows in lists</span>
        </section>
      )}
      {items.length > 0 && (
        <ReadyChecklist
          title="Ready to publish"
          items={items}
          note="Create draft saves it here only. Publish it from the entry when it's ready."
        />
      )}
    </>
  );
}
