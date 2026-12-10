'use client';

import { usePathname, useSearchParams } from 'next/navigation';

type Changes = Record<string, string | null>;

// A list's tab, search, filters and page live in the address, so a view can be shared, but they
// change in the browser only: the list is already all here, so nothing waits on the server.
export function useListParams() {
  const params = useSearchParams();
  const pathname = usePathname();
  const hrefFor = (changes: Changes) => {
    const next = new URLSearchParams(params);
    for (const [name, value] of Object.entries(changes)) {
      if (value) next.set(name, value);
      else next.delete(name);
    }
    return next.size ? `${pathname}?${next}` : pathname;
  };
  return {
    get: (name: string) => params.get(name) ?? undefined,
    hrefFor,
    set: (changes: Changes) => window.history.replaceState(null, '', hrefFor(changes)),
  };
}
