'use client';

import { useEffect, useState, type KeyboardEvent, type ReactNode } from 'react';
import styles from './ProductPage.module.css';

export interface FactsTab {
  id: string;
  title: string;
  body: ReactNode;
}

// One part of the details at a time. Every part stays in the page for search engines; a link to
// #installation, say, opens that part.
export function FactsTabs({ tabs }: { tabs: FactsTab[] }) {
  const [open, setOpen] = useState(tabs[0]?.id);

  useEffect(() => {
    const fromHash = () => {
      const id = window.location.hash.slice(1);
      if (tabs.some((tab) => tab.id === id)) setOpen(id);
    };
    fromHash();
    window.addEventListener('hashchange', fromHash);
    return () => window.removeEventListener('hashchange', fromHash);
  }, [tabs]);

  const step = (event: KeyboardEvent<HTMLDivElement>) => {
    const by = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (!by) return;
    const index = tabs.findIndex((tab) => tab.id === open);
    const next = tabs[(index + by + tabs.length) % tabs.length];
    if (!next) return;
    setOpen(next.id);
    document.getElementById(`${next.id}-tab`)?.focus();
  };

  return (
    <>
      <div role="tablist" aria-label="Product details" className={styles.factsNav} onKeyDown={step}>
        {tabs.map((tab) => (
          <button
            key={tab.id}
            id={`${tab.id}-tab`}
            type="button"
            role="tab"
            aria-selected={tab.id === open}
            aria-controls={tab.id}
            tabIndex={tab.id === open ? 0 : -1}
            onClick={() => setOpen(tab.id)}
          >
            {tab.title}
          </button>
        ))}
      </div>
      {tabs.map((tab) => (
        <section
          key={tab.id}
          id={tab.id}
          role="tabpanel"
          aria-labelledby={`${tab.id}-tab`}
          hidden={tab.id !== open}
          className={styles.factsSection}
        >
          <h2 className={styles.visuallyHidden}>{tab.title}</h2>
          {tab.body}
        </section>
      ))}
    </>
  );
}
