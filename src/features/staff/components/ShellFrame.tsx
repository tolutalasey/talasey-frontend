'use client';

import { usePathname } from 'next/navigation';
import { StaffToasts } from '../forms/toasts';
import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { CloseIcon } from '@/ui/icons';
import { ChevronLeftIcon, ChevronRightIcon, MenuIcon } from './icons';
import styles from './Shell.module.css';

interface Props {
  sidebar: ReactNode;
  bar: ReactNode;
  children: ReactNode;
}

const COLLAPSED_KEY = 'talasey_staff_menu_collapsed';

// Whether the menu is shrunk, kept in this browser so it stays that way from page to page.
const collapsedStore = {
  listeners: new Set<() => void>(),
  subscribe(listener: () => void) {
    collapsedStore.listeners.add(listener);
    window.addEventListener('storage', listener);
    return () => {
      collapsedStore.listeners.delete(listener);
      window.removeEventListener('storage', listener);
    };
  },
  read() {
    try {
      return window.localStorage.getItem(COLLAPSED_KEY) === '1';
    } catch {
      return false;
    }
  },
  write(collapsed: boolean) {
    try {
      window.localStorage.setItem(COLLAPSED_KEY, collapsed ? '1' : '0');
    } catch {
      // Private windows may not keep it; the menu still works for this page.
    }
    collapsedStore.listeners.forEach((listener) => listener());
  },
};

// On small screens the sidebar slides in over the page and closes when a link is followed. On
// large screens it can shrink to its icons, remembered on this computer.
export function ShellFrame({ sidebar, bar, children }: Props) {
  const collapsed = useSyncExternalStore(
    collapsedStore.subscribe,
    collapsedStore.read,
    () => false,
  );
  const toggleCollapsed = () => collapsedStore.write(!collapsed);
  const pathname = usePathname();
  // Remembers the page the menu was opened on, so following a link closes it.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const setOpen = (value: boolean) => setOpenOn(value ? pathname : null);

  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) => event.key === 'Escape' && setOpenOn(null);
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [open]);

  return (
    <div className={styles.shell} data-staff="" data-collapsed={collapsed || undefined}>
      <aside id="staff-sidebar" className={styles.side} data-open={open || undefined}>
        <button
          type="button"
          className={styles.close}
          onClick={() => setOpen(false)}
          aria-label="Close the menu"
        >
          <CloseIcon />
        </button>
        <button
          type="button"
          className={styles.collapse}
          onClick={toggleCollapsed}
          aria-pressed={collapsed}
          title={collapsed ? 'Show the menu names' : 'Shrink the menu to icons'}
        >
          {collapsed ? <ChevronRightIcon /> : <ChevronLeftIcon />}
          <span className={styles.navText}>Shrink menu</span>
        </button>
        {sidebar}
      </aside>
      {open && (
        <button
          type="button"
          className={styles.scrim}
          aria-label="Close the menu"
          onClick={() => setOpen(false)}
        />
      )}
      <div className={styles.body}>
        <header className={styles.bar} data-staff-bar="">
          <button
            type="button"
            className={styles.menu}
            aria-expanded={open}
            aria-controls="staff-sidebar"
            onClick={() => setOpen(true)}
          >
            <MenuIcon />
            <span className={styles.hidden}>Menu</span>
          </button>
          {bar}
        </header>
        {children}
      </div>
      <StaffToasts />
    </div>
  );
}
