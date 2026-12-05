'use client';

// When the admin has been updated while someone was editing, their save can't reach the new
// version. What they typed is kept here, the page reloads, and it is put back.

const OUTDATED = /Server Action .* was not found|failed-to-find-server-action/i;

export const isOutdated = (error: unknown) =>
  OUTDATED.test(error instanceof Error ? error.message : String(error));

type Typed = HTMLInputElement | HTMLTextAreaElement;

const TEXT_TYPES = new Set(['text', 'email', 'url', 'search', 'tel', 'number', '']);

const keyOf = (id: string) => `talasey-draft:${window.location.pathname}:${id}`;

function typedFields(form: HTMLFormElement): Typed[] {
  return [...form.elements].filter(
    (element): element is Typed =>
      (element instanceof HTMLTextAreaElement ||
        (element instanceof HTMLInputElement && TEXT_TYPES.has(element.type))) &&
      Boolean(element.name) &&
      !element.disabled,
  );
}

export function keepDraft(id: string, form: HTMLFormElement) {
  const values = typedFields(form).map((field) => [field.name, field.value]);
  try {
    sessionStorage.setItem(keyOf(id), JSON.stringify(values));
  } catch {
    // Storage full or blocked: the reload still happens.
  }
}

// Puts typed text back through the field's own setter, so React and the form see the change.
export function restoreDraft(id: string, form: HTMLFormElement): boolean {
  let saved: [string, string][];
  try {
    saved = JSON.parse(sessionStorage.getItem(keyOf(id)) ?? '[]') as [string, string][];
    sessionStorage.removeItem(keyOf(id));
  } catch {
    return false;
  }
  if (saved.length === 0) return false;
  const seen = new Map<string, number>();
  let restored = false;
  for (const field of typedFields(form)) {
    const index = seen.get(field.name) ?? 0;
    seen.set(field.name, index + 1);
    const value = saved.filter(([name]) => name === field.name)[index]?.[1];
    if (value === undefined || value === field.value) continue;
    const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field), 'value')?.set;
    setter?.call(field, value);
    field.dispatchEvent(new Event('input', { bubbles: true }));
    restored = true;
  }
  return restored;
}
