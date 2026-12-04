import { useSyncExternalStore } from 'react';

export interface FormState {
  dirty: boolean;
  pending: boolean;
  justSaved: boolean;
}

const IDLE: FormState = { dirty: false, pending: false, justSaved: false };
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
