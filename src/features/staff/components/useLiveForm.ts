'use client';

import { useCallback, useSyncExternalStore } from 'react';
import { FORM_CHANGED } from '../forms/StaffForm';

const versions = new Map<string, number>();
const bump = (id: string) => versions.set(id, (versions.get(id) ?? 0) + 1);

// The form with this id, drawn again whenever anything in it changes, including photos chosen
// in a picker, for panels beside a form that follow what has been typed.
export function useLiveForm(id: string): HTMLFormElement | null {
  const subscribe = useCallback(
    (notify: () => void) => {
      const element = document.getElementById(id);
      if (!(element instanceof HTMLFormElement)) return () => {};
      const redraw = () => {
        bump(id);
        notify();
      };
      const watcher = new MutationObserver(redraw);
      watcher.observe(element, { subtree: true, childList: true, attributes: true });
      element.addEventListener('input', redraw);
      element.addEventListener('change', redraw);
      element.addEventListener(FORM_CHANGED, redraw);
      // Drawn once the form is there, since it arrives in the same pass as the panel.
      bump(id);
      return () => {
        watcher.disconnect();
        element.removeEventListener('input', redraw);
        element.removeEventListener('change', redraw);
        element.removeEventListener(FORM_CHANGED, redraw);
      };
    },
    [id],
  );
  const version = useSyncExternalStore(
    subscribe,
    () => versions.get(id) ?? 0,
    () => 0,
  );
  if (typeof document === 'undefined' || version === 0) return null;
  const element = document.getElementById(id);
  return element instanceof HTMLFormElement ? element : null;
}

// What a field holds now, trimmed: empty when it is blank or missing.
export const valueOf = (form: HTMLFormElement | null, name: string) => {
  const value = form ? new FormData(form).get(name) : null;
  return typeof value === 'string' ? value.trim() : '';
};
