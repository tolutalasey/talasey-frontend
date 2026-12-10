'use client';

import {
  Fragment,
  useCallback,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  useTransition,
  type FocusEvent,
  type FormEvent,
  type ReactNode,
} from 'react';
import { useRouter } from 'next/navigation';
import { FormValidationContext } from 'react-aria-components';
import { check, fieldsOf, type FieldProblems, type FormRules } from './checks';
import { setFormState, useFormState } from './form-state';
import type { FormAction, FormResult } from './result';
import { toast } from './toasts';
import { WORDING } from '@/lib/problems/wording';
import { reportProblem } from '@/lib/report-problem';
import { isOutdated, keepDraft, restoreDraft } from './draft';
import { BeforeSaveContext, type BeforeSave } from './uploads-context';
import styles from './StaffForm.module.css';

interface Props {
  id: string;
  action: FormAction;
  rules?: FormRules;
  children: ReactNode;
  className?: string;
  onSaved?: () => void;
  // Off where the page shows the problems itself, as the product editor's checklist does.
  summary?: boolean;
  // No toasts, for pages that show the result themselves, such as the product editor's activity.
  quiet?: boolean;
  // Fills the width of the page, as the content studio does.
  wide?: boolean;
  // Off where the page redraws its own fields from the saved version, as the content studio
  // does, so the open section, tab and preview stay as they were.
  redrawOnSave?: boolean;
}

interface Shown {
  fields: FieldProblems;
  general: string[];
}

const NONE: Shown = { fields: {}, general: [] };

const fieldNamed = (form: HTMLFormElement | null, name: string) =>
  form ? (fieldsOf(form).find((each) => each.name === name) ?? null) : null;

// What the form holds right now, so a change that is undone again doesn't count as unsaved.
const snapshotOf = (form: HTMLFormElement) =>
  JSON.stringify(
    [...new FormData(form)].map(([name, value]) =>
      typeof value === 'string' ? [name, value] : [name, value.name, value.size],
    ),
  );

// Sent from inside a form after it changes what the form will send.
export const FORM_CHANGED = 'staff-form-changed';

// Tells the form around an element that what it will send has changed.
export const announceFormChange = (element: Element | null) =>
  element?.dispatchEvent(new Event(FORM_CHANGED, { bubbles: true }));

const nameOf = (target: EventTarget) =>
  target instanceof HTMLInputElement ||
  target instanceof HTMLSelectElement ||
  target instanceof HTMLTextAreaElement
    ? target.name
    : '';

const formOf = (target: Element) =>
  target instanceof HTMLInputElement ||
  target instanceof HTMLSelectElement ||
  target instanceof HTMLTextAreaElement
    ? target.form
    : null;

const withProblem = (fields: FieldProblems, name: string, problem?: string): FieldProblems => {
  const rest = Object.fromEntries(Object.entries(fields).filter(([key]) => key !== name));
  return problem ? { ...rest, [name]: problem } : rest;
};

const goTo = (field: HTMLElement | null) => {
  field?.focus({ preventScroll: true });
  field?.scrollIntoView({ block: 'center', behavior: 'smooth' });
};

// A staff form: checks every field before sending, sends without leaving the page, keeps what
// was typed and chosen when something is wrong, and shows the result as a toast.
export function StaffForm({
  id,
  action,
  rules,
  children,
  className,
  onSaved,
  summary: showSummary = true,
  quiet = false,
  wide = false,
  redrawOnSave = true,
}: Props) {
  const form = useRef<HTMLFormElement>(null);
  const summary = useRef<HTMLDivElement>(null);
  const { dirty } = useFormState(id);

  useEffect(() => {
    const element = form.current;
    if (!element) return;
    const timer = window.setTimeout(() => {
      if (restoreDraft(id, element)) {
        toast.success('What you typed is back', 'Check it, then save again.');
      }
    }, 300);
    return () => window.clearTimeout(timer);
  }, [id]);

  // Leaving or reloading with unsaved changes asks first, so typed work is never lost by accident.
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [shown, setShown] = useState<Shown>(NONE);
  const touched = useRef(new Set<string>());
  // Bumped after a save, so every field starts again from the saved values.
  const [version, setVersion] = useState(0);
  const saved = useRef<string | null>(null);

  // Whenever the form is clean and settled, such as on opening or after a save has been drawn
  // again, what it holds becomes the state that changes are compared with.
  useEffect(() => {
    if (!dirty && !pending && form.current) saved.current = snapshotOf(form.current);
  }, [dirty, pending, version]);

  useEffect(() => setFormState(id, { pending }), [id, pending]);
  useEffect(() => setFormState(id, { problems: shown }), [id, shown]);

  const show = useCallback(
    (next: Shown, focus: boolean) => {
      setShown(next);
      if (focus) {
        requestAnimationFrame(() =>
          (
            summary.current ?? document.querySelector<HTMLElement>(`[data-problems-for="${id}"]`)
          )?.focus(),
        );
      }
    },
    [id],
  );

  const finish = (result: FormResult) => {
    if (result.ok) {
      show(NONE, false);
      touched.current.clear();
      // The saved page came back with the reply, so the fields are drawn again from it and show
      // what was saved, never the version from before.
      if (redrawOnSave) startTransition(() => setVersion((current) => current + 1));
      form.current?.closest('details')?.removeAttribute('open');
      setFormState(id, { dirty: false, justSaved: true, saves: Date.now() });
      window.setTimeout(() => setFormState(id, { justSaved: false }), 1500);
      if (!quiet) toast.success(result.message);
      onSaved?.();
      if (result.go) router.push(result.go);
      return;
    }
    const onFields = new Set(Object.values(result.fields ?? {}));
    show(
      {
        fields: result.fields ?? {},
        general: result.problems.filter((problem) => !onFields.has(problem)),
      },
      true,
    );
    if (result.reference) {
      toast.failure(WORDING.ourSide.title, `Your changes are still here. Ref ${result.reference}`);
    } else if (!quiet) {
      toast.failure("Couldn't save", 'Your changes are still here. See what to fix at the top.');
    }
  };

  const steps = useRef(new Set<BeforeSave>());
  const addStep = useCallback((step: BeforeSave) => {
    steps.current.add(step);
    return () => void steps.current.delete(step);
  }, []);

  const send = (element: HTMLFormElement, submitter: HTMLElement | null) =>
    startTransition(async () => {
      const sent: { field: string; value: string }[] = [];
      for (const step of steps.current) {
        const outcome = await step();
        if (outcome && 'problem' in outcome) {
          finish({
            ok: false,
            problems: [outcome.problem],
            fields: { [outcome.field]: outcome.problem },
          });
          return;
        }
        if (outcome) sent.push(outcome);
      }
      const data = new FormData(element, submitter);
      for (const { field, value } of sent) data.set(field, value);
      try {
        finish(await action(null, data));
      } catch (error) {
        if (isOutdated(error)) {
          keepDraft(id, element);
          setFormState(id, { dirty: false });
          toast.success(WORDING.updated.title, 'Reloading. What you typed will be put back.');
          window.setTimeout(() => window.location.reload(), 1200);
          return;
        }
        const reference = reportProblem({
          area: 'admin',
          message: `Saving ${id} failed`,
          detail: error instanceof Error ? error.message : String(error),
        });
        const wording = navigator.onLine ? WORDING.ourSide : WORDING.offline;
        toast.failure(wording.title, `Your changes are still here. Ref ${reference}`, () =>
          send(element, submitter),
        );
      }
    });

  // Plain inputs, such as the cells of the options table, show a problem with a red border.
  useEffect(() => {
    const element = form.current;
    if (!element) return;
    for (const field of fieldsOf(element)) {
      if (shown.fields[field.name]) field.setAttribute('aria-invalid', 'true');
      else if (field.getAttribute('aria-invalid') === 'true') field.removeAttribute('aria-invalid');
    }
  }, [shown.fields]);

  const noticeChange = (element: HTMLFormElement, target: EventTarget) => {
    const name = nameOf(target);
    setFormState(id, {
      dirty: saved.current === null || snapshotOf(element) !== saved.current,
      justSaved: false,
    });
    if (!name) return;
    touched.current.add(name);
    setShown((current) =>
      name in current.fields
        ? {
            ...current,
            fields: withProblem(current.fields, name, check(element, rules, name)[name]),
          }
        : current,
    );
  };

  // Caught on the way down, before any field can stop the event: checkboxes stop their change
  // events from bubbling. Fields placed elsewhere on the page, such as the "Show on the shop"
  // switch in the side column, belong to the form too.
  const noticeField = useEffectEvent(noticeChange);
  useEffect(() => {
    const element = form.current;
    if (!element) return;
    const field = (event: Event) => {
      const target = event.target;
      if (
        (target instanceof HTMLInputElement ||
          target instanceof HTMLSelectElement ||
          target instanceof HTMLTextAreaElement) &&
        target.form === element
      ) {
        noticeField(element, target);
      }
    };
    // A part of the form that changes what it sends without a field event, such as photos
    // dragged into a new order, says so with this event.
    const announced = (event: Event) => noticeField(element, event.target ?? element);
    element.addEventListener(FORM_CHANGED, announced);
    document.addEventListener('change', field, true);
    document.addEventListener('input', field, true);
    return () => {
      element.removeEventListener(FORM_CHANGED, announced);
      document.removeEventListener('change', field, true);
      document.removeEventListener('input', field, true);
    };
  }, []);

  const left = (event: FocusEvent<HTMLFormElement>) => {
    const name = nameOf(event.target);
    if (!name || !touched.current.has(name)) return;
    const problem = check(event.currentTarget, rules, name)[name];
    setShown((current) => ({ ...current, fields: withProblem(current.fields, name, problem) }));
  };

  useEffect(() => {
    const element = form.current;
    if (!element) return;
    const save = (event: KeyboardEvent) => {
      if (
        (event.metaKey || event.ctrlKey) &&
        event.key === 's' &&
        element.contains(document.activeElement)
      ) {
        event.preventDefault();
        element.requestSubmit();
      }
    };
    document.addEventListener('keydown', save);
    return () => document.removeEventListener('keydown', save);
  }, []);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    const element = event.currentTarget;
    const problems = check(element, rules);
    if (Object.keys(problems).length > 0) {
      show({ fields: problems, general: [] }, true);
      return;
    }
    show(NONE, false);
    // Saved with Ctrl+S, the field being typed in is let go first, so its change is counted now
    // and not when the saved fields replace it.
    const typing = document.activeElement;
    if (typing instanceof HTMLElement && (element.contains(typing) || formOf(typing) === element)) {
      typing.blur();
    }
    send(element, (event.nativeEvent as SubmitEvent).submitter);
  };

  const entries = Object.entries(shown.fields);
  const count = entries.length + shown.general.length;

  return (
    <BeforeSaveContext.Provider value={addStep}>
      <FormValidationContext.Provider value={shown.fields}>
        <form
          ref={form}
          id={id}
          noValidate
          onSubmit={submit}
          onBlur={left}
          className={className}
          aria-busy={pending || undefined}
          data-wide={wide ? '' : undefined}
        >
          {showSummary && count > 0 && (
            <div ref={summary} className={styles.summary} tabIndex={-1} role="alert">
              <strong>
                {count === 1
                  ? '1 thing to fix before saving'
                  : `${count} things to fix before saving`}
              </strong>
              <ul>
                {entries.map(([name, problem]) => (
                  <li key={name}>
                    <a
                      href={`#${name}`}
                      onClick={(event) => {
                        event.preventDefault();
                        goTo(fieldNamed(form.current, name));
                      }}
                    >
                      {problem}
                    </a>
                  </li>
                ))}
                {shown.general.map((problem) => (
                  <li key={problem}>{problem}</li>
                ))}
              </ul>
            </div>
          )}
          <Fragment key={version}>{children}</Fragment>
        </form>
      </FormValidationContext.Provider>
    </BeforeSaveContext.Provider>
  );
}
