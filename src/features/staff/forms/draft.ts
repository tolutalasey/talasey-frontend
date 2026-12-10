'use client';

// Unsaved changes in an editor, kept in this browser as they are made, so a reload, a crash or
// an update to the admin never loses them. Photos chosen but not yet saved are kept too.

const OUTDATED = /Server Action .* was not found|failed-to-find-server-action/i;

export const isOutdated = (error: unknown) =>
  OUTDATED.test(error instanceof Error ? error.message : String(error));

type Field = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

type Kept =
  | { name: string; kind: 'text'; value: string }
  | { name: string; kind: 'checked'; value: boolean }
  | { name: string; kind: 'select'; value: string[] }
  | { name: string; kind: 'files'; value: File[] };

export interface Draft {
  fields: Kept[];
  savedAt: number;
}

const DATABASE = 'talasey-drafts';
const STORE = 'drafts';
const PUT_BACK_AFTER_RELOAD = 'talasey-draft-put-back';

const keyOf = (id: string) => `${window.location.pathname}:${id}`;

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function inStore<T>(
  mode: IDBTransactionMode,
  work: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T | null> {
  try {
    const database = await open();
    return await new Promise<T>((resolve, reject) => {
      const request = work(database.transaction(STORE, mode).objectStore(STORE));
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    }).finally(() => database.close());
  } catch {
    // Private browsing or storage turned off: the editor still works, without drafts.
    return null;
  }
}

const fieldsOf = (form: HTMLFormElement): Field[] =>
  [...form.elements].filter(
    (element): element is Field =>
      (element instanceof HTMLInputElement ||
        element instanceof HTMLTextAreaElement ||
        element instanceof HTMLSelectElement) &&
      Boolean(element.name) &&
      !element.disabled &&
      element.type !== 'hidden' &&
      element.type !== 'submit' &&
      element.type !== 'button',
  );

function keptOf(field: Field): Kept {
  if (field instanceof HTMLSelectElement) {
    return {
      name: field.name,
      kind: 'select',
      value: [...field.selectedOptions].map((option) => option.value),
    };
  }
  if (field.type === 'checkbox' || field.type === 'radio') {
    return { name: field.name, kind: 'checked', value: (field as HTMLInputElement).checked };
  }
  if (field.type === 'file') {
    return {
      name: field.name,
      kind: 'files',
      value: [...((field as HTMLInputElement).files ?? [])],
    };
  }
  return { name: field.name, kind: 'text', value: field.value };
}

export function draftOf(form: HTMLFormElement): Draft {
  return { fields: fieldsOf(form).map(keptOf), savedAt: Date.now() };
}

export const keepDraft = (id: string, draft: Draft) =>
  inStore('readwrite', (store) => store.put(draft, keyOf(id)));

export const findDraft = (id: string) =>
  inStore<Draft | undefined>('readonly', (store) => store.get(keyOf(id)));

export const dropDraft = (id: string) => inStore('readwrite', (store) => store.delete(keyOf(id)));

// After an update to the admin the page reloads itself; the draft then goes straight back.
export const putBackAfterReload = (id: string) =>
  sessionStorage.setItem(PUT_BACK_AFTER_RELOAD, keyOf(id));

export function putsBackNow(id: string) {
  const now = sessionStorage.getItem(PUT_BACK_AFTER_RELOAD) === keyOf(id);
  if (now) sessionStorage.removeItem(PUT_BACK_AFTER_RELOAD);
  return now;
}

const tell = (field: Field, type: 'input' | 'change') =>
  field.dispatchEvent(new Event(type, { bubbles: true }));

function setText(field: HTMLInputElement | HTMLTextAreaElement, value: string) {
  if (field.value === value) return;
  Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field), 'value')?.set?.call(field, value);
  tell(field, 'input');
}

function putBack(field: Field, kept: Kept) {
  if (kept.kind === 'files' && field instanceof HTMLInputElement) {
    if (kept.value.length === 0) return;
    const files = new DataTransfer();
    kept.value.forEach((file) => files.items.add(file));
    field.files = files.files;
    tell(field, 'change');
  } else if (kept.kind === 'checked' && field instanceof HTMLInputElement) {
    if (field.checked !== kept.value) field.click();
  } else if (kept.kind === 'select' && field instanceof HTMLSelectElement) {
    const before = [...field.selectedOptions].map((option) => option.value).join('\n');
    if (before === kept.value.join('\n')) return;
    [...field.options].forEach((option) => (option.selected = kept.value.includes(option.value)));
    tell(field, 'change');
  } else if (kept.kind === 'text' && !(field instanceof HTMLSelectElement)) {
    setText(field, kept.value);
  }
}

// Fields with the same name are matched in the order they appear on the page.
function putBackAll(form: HTMLFormElement, kept: Kept[]) {
  const seen = new Map<string, number>();
  for (const field of fieldsOf(form)) {
    const index = seen.get(field.name) ?? 0;
    seen.set(field.name, index + 1);
    const match = kept.filter((each) => each.name === field.name)[index];
    if (match) putBack(field, match);
  }
}

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(() => resolve(null)));

// Photos go back first, since choosing them adds their own fields, such as each photo's
// description, which are filled in on the next pass.
export async function restoreDraft(form: HTMLFormElement, draft: Draft) {
  putBackAll(
    form,
    draft.fields.filter((kept) => kept.kind === 'files'),
  );
  await nextFrame();
  await nextFrame();
  putBackAll(
    form,
    draft.fields.filter((kept) => kept.kind !== 'files'),
  );
}
