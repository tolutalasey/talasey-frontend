export type FieldProblems = Record<string, string>;
export type FormRules = (form: FormData) => FieldProblems;

type Field = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

const isField = (element: Element): element is Field =>
  element instanceof HTMLInputElement ||
  element instanceof HTMLSelectElement ||
  element instanceof HTMLTextAreaElement;

export const labelOf = (field: Field) =>
  (field.labels?.[0]?.textContent ?? field.getAttribute('aria-label') ?? field.name)
    .replace(/\(required\)/i, '')
    .trim();

// Problems the browser finds itself. A message set by the form (customError) is ours, so it
// doesn't count here; the rules below decide it again.
const NATIVE = [
  'valueMissing',
  'typeMismatch',
  'patternMismatch',
  'tooLong',
  'tooShort',
  'rangeUnderflow',
  'rangeOverflow',
  'stepMismatch',
  'badInput',
] as const;

function problemOf(field: Field): string | null {
  if (!NATIVE.some((kind) => field.validity[kind])) return null;
  const label = labelOf(field);
  if (field.validity.valueMissing) {
    return field instanceof HTMLSelectElement || field.type === 'file'
      ? `Choose ${label.toLowerCase()}`
      : `Fill in ${label.toLowerCase()}`;
  }
  return field.dataset.problem ?? `Check ${label.toLowerCase()}: ${field.validationMessage}`;
}

export const fieldsOf = (form: HTMLFormElement) =>
  Array.from(form.elements).filter(
    (element): element is Field =>
      isField(element) && Boolean(element.name) && element.willValidate,
  );

// Every problem the browser can find: required fields, formats and the form's own rules.
export function check(form: HTMLFormElement, rules?: FormRules, only?: string): FieldProblems {
  const problems: FieldProblems = {};
  for (const field of fieldsOf(form)) {
    if (only && field.name !== only) continue;
    const problem = problemOf(field);
    if (problem && !problems[field.name]) problems[field.name] = problem;
  }
  const own = rules?.(new FormData(form)) ?? {};
  for (const [name, problem] of Object.entries(own)) {
    if (!only || name === only) problems[name] ??= problem;
  }
  return problems;
}
