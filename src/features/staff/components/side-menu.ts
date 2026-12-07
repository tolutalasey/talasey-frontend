'use client';

import { useEffect, useState, type CSSProperties } from 'react';

// How wide the dashboard's side menu is now: collapsed or not, and nothing where it folds away.
function sideMenuWidth() {
  const shell = document.querySelector<HTMLElement>('[data-staff]');
  if (!shell || !window.matchMedia('(min-width: 64rem)').matches) return '0px';
  return getComputedStyle(shell).getPropertyValue('--side-width').trim() || '0px';
}

// The side menu stays in view beside every dialog: a dialog and its shade start where the menu
// ends. Give the result to the dialog's overlay as its style.
export function useBesideSideMenu(open: boolean): CSSProperties {
  const [side, setSide] = useState('0px');
  useEffect(() => {
    if (!open) return;
    const measure = () => setSide(sideMenuWidth());
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [open]);
  return { '--side-menu': side } as CSSProperties;
}
