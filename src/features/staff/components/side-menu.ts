'use client';

import { useEffect, useState, type CSSProperties } from 'react';

// How wide the dashboard's side menu is now: collapsed or not, and nothing where it folds away.
function sideMenuWidth() {
  const shell = document.querySelector<HTMLElement>('[data-staff]');
  if (!shell || !window.matchMedia('(min-width: 64rem)').matches) return '0px';
  return getComputedStyle(shell).getPropertyValue('--side-width').trim() || '0px';
}

// How tall the bar across the top of the dashboard is, with its breadcrumbs.
function topBarHeight() {
  const bar = document.querySelector<HTMLElement>('[data-staff-bar]');
  return bar ? `${Math.round(bar.getBoundingClientRect().height)}px` : '0px';
}

// The side menu stays in view beside every dialog: a dialog and its shade start where the menu
// ends. A full-page dialog also starts below the top bar, so it takes the page's own place.
// Give the result to the dialog's overlay as its style.
export function useBesideSideMenu(open: boolean): CSSProperties {
  const [side, setSide] = useState('0px');
  const [top, setTop] = useState('0px');
  useEffect(() => {
    if (!open) return;
    const measure = () => {
      setSide(sideMenuWidth());
      setTop(topBarHeight());
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [open]);
  return { '--side-menu': side, '--top-bar': top } as CSSProperties;
}
