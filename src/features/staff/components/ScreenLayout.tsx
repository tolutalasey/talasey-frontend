'use client';

import { useLayoutEffect } from 'react';

type Layout = 'studio' | 'ownHeader';

const ATTRIBUTE: Record<Layout, string> = {
  studio: 'data-fills-screen',
  ownHeader: 'data-own-header',
};

const showing: Record<Layout, number> = { studio: 0, ownHeader: 0 };

// Marks the page while this screen is on show. A page kept loaded in the background after
// leaving it removes its mark, so the next page scrolls and shows the top bar as usual.
export function ScreenLayout({ layout }: { layout: Layout }) {
  useLayoutEffect(() => {
    const root = document.documentElement;
    showing[layout] += 1;
    root.setAttribute(ATTRIBUTE[layout], '');
    return () => {
      showing[layout] -= 1;
      if (showing[layout] === 0) root.removeAttribute(ATTRIBUTE[layout]);
    };
  }, [layout]);
  return null;
}
