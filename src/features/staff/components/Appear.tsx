'use client';

import { useEffect, useState, type ReactNode } from 'react';
import styles from './Appear.module.css';

const seen = new Set<string>();
let settled = false;

interface Props {
  id: string;
  children: ReactNode;
  className?: string;
}

// Something new on the page, such as a photo just added, grows into place. Things already
// there when the page opened, or drawn again after a save, stay still.
export function Appear({ id, children, className }: Props) {
  const [fresh] = useState(() => settled && !seen.has(id));
  useEffect(() => {
    seen.add(id);
    const timer = window.setTimeout(() => {
      settled = true;
    }, 0);
    return () => window.clearTimeout(timer);
  }, [id]);
  return (
    <div
      className={[styles.appear, className].filter(Boolean).join(' ')}
      data-fresh={fresh || undefined}
    >
      {children}
    </div>
  );
}
