'use client';

import { useEffect } from 'react';

// Opens the filters drawer from a filter's name on the bar, with that filter unfolded, and
// closes it from the cross, the shaded page, Escape or View results. The buttons that need this
// stay hidden until it has loaded.
export function FilterDrawer({ drawerId, formId }: { drawerId: string; formId: string }) {
  useEffect(() => {
    const drawer = document.getElementById(drawerId);
    const form = document.getElementById(formId);
    if (!(drawer instanceof HTMLDetailsElement) || !(form instanceof HTMLFormElement)) return;
    const shown = form.querySelectorAll<HTMLElement>(
      '[data-open-filter], button[data-close-filters]',
    );
    shown.forEach((button) => (button.hidden = false));

    const close = () => {
      drawer.open = false;
      drawer.querySelector('summary')?.focus();
    };
    const onClick = (event: MouseEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      const opener = target?.closest<HTMLElement>('[data-open-filter]');
      if (opener) {
        const section = drawer.querySelector<HTMLDetailsElement>(
          `[data-filter="${opener.dataset.openFilter}"]`,
        );
        drawer.open = true;
        if (section) {
          section.open = true;
          section.querySelector('summary')?.focus();
        }
        return;
      }
      if (target?.closest('[data-close-filters]')) close();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && drawer.open) close();
    };
    const onSubmit = (event: SubmitEvent) => {
      if (!form.dataset.applyOnChange) return;
      event.preventDefault();
      close();
    };

    form.addEventListener('click', onClick);
    form.addEventListener('submit', onSubmit);
    document.addEventListener('keydown', onKey);
    return () => {
      form.removeEventListener('click', onClick);
      form.removeEventListener('submit', onSubmit);
      document.removeEventListener('keydown', onKey);
      shown.forEach((button) => (button.hidden = true));
    };
  }, [drawerId, formId]);

  return null;
}
