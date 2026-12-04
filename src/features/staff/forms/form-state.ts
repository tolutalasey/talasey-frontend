'use client';

import { useSyncExternalStore } from 'react';

export interface FormProblems {
  fields: Record<string, string>;
  general: string[];
}

export interface FormState {
  dirty: boolean;
  pending: boolean;
  justSaved: boolean;
  problems: FormProblems;
  // Bumped after each save, for panels that show what was saved.
  saves: number;
}

const IDLE: FormState = {
  dirty: false,
  pending: false,
  justSaved: false,
  problems: { fields: {}, general: [] },
  saves: 0,
};
const states = new Map<string, FormState>();
const listeners = new Set<() => void>();

export function setFormState(id: string, change: Partial<FormState>) {
  states.set(id, { ...(states.get(id) ?? IDLE), ...change });
  for (const listener of listeners) listener();
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

// A form's state for controls outside it, such as a Save button in the page header.
export function useFormState(id: string): FormState {
  return useSyncExternalStore(
    subscribe,
    () => states.get(id) ?? IDLE,
    () => IDLE,
  );
}
