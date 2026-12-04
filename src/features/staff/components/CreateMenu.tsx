import type { ReactNode } from 'react';
import { PlusIcon } from './icons';
import styles from './Staff.module.css';

interface Props {
  label: string;
  children: ReactNode;
  icon?: ReactNode;
  variant?: 'primary' | 'secondary';
}

// A button in the page header that opens a small form, without needing JavaScript.
export function CreateMenu({ label, children, icon = <PlusIcon />, variant = 'primary' }: Props) {
  return (
    <details className={styles.createMenu}>
      <summary className={variant === 'primary' ? styles.primaryLink : styles.secondaryLink}>
        {icon}
        {label}
      </summary>
      <div className={styles.createPanel}>{children}</div>
    </details>
  );
}
