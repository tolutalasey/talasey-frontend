'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronIcon } from '@/ui/icons';
import styles from './HomeSections.module.css';

// A row that scrolls sideways, by swipe or by the arrows either side, a screen of cards at a time.
export function Carousel({ label, children }: { label: string; children: ReactNode }) {
  const row = useRef<HTMLUListElement>(null);
  const [ends, setEnds] = useState({ start: true, end: false });

  useEffect(() => {
    const list = row.current;
    if (!list) return;
    const update = () =>
      setEnds({
        start: list.scrollLeft <= 1,
        end: list.scrollLeft + list.clientWidth >= list.scrollWidth - 1,
      });
    update();
    list.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      list.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  const move = (direction: 1 | -1) =>
    row.current?.scrollBy({ left: direction * row.current.clientWidth, behavior: 'smooth' });

  return (
    <div className={styles.carousel}>
      <button
        type="button"
        className={`${styles.arrow} ${styles.previous}`}
        aria-label="Previous products"
        disabled={ends.start}
        onClick={() => move(-1)}
      >
        <ChevronIcon width={32} height={32} strokeWidth={1.2} />
      </button>
      <ul className={styles.track} ref={row} aria-label={label}>
        {children}
      </ul>
      <button
        type="button"
        className={`${styles.arrow} ${styles.next}`}
        aria-label="Next products"
        disabled={ends.end}
        onClick={() => move(1)}
      >
        <ChevronIcon width={32} height={32} strokeWidth={1.2} />
      </button>
    </div>
  );
}
