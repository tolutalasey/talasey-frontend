'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

let first: string | null = null;
let moved = false;

// Whether the visitor has already moved between pages here, so going back stays on the site.
export const movedWithinSite = () => moved;

export function useNavigationMemory() {
  const path = usePathname();
  useEffect(() => {
    if (first === null) first = path;
    else if (path !== first) moved = true;
  }, [path]);
}
