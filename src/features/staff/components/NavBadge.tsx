import styles from './Shell.module.css';

export function NavBadge({ count, label }: { count: number; label: string }) {
  if (count <= 0) return null;
  return (
    <span className={styles.navBadge} aria-label={`${count} ${label}`}>
      {count > 99 ? '99+' : count}
    </span>
  );
}
