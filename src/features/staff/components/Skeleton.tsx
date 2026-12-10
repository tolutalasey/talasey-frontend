import type { CSSProperties } from 'react';
import { ScreenLayout } from './ScreenLayout';
import styles from './Skeleton.module.css';

function Bone({ width, height = '0.875rem' }: { width: string; height?: string }) {
  return <span className={styles.bone} style={{ width, height } as CSSProperties} />;
}

const ROW_WIDTHS = ['46%', '38%', '52%', '33%', '44%', '40%', '49%', '36%'];

// The shape of a list page while it loads: heading, toolbar and rows.
export function ListSkeleton() {
  return (
    <div className={styles.page} aria-busy="true" aria-label="Loading">
      <div className={styles.header}>
        <Bone width="14rem" height="2rem" />
        <Bone width="24rem" />
      </div>
      <div className={styles.panel}>
        <div className={styles.toolbar}>
          <Bone width="22rem" height="2.25rem" />
          <Bone width="18rem" height="2.25rem" />
        </div>
        {ROW_WIDTHS.map((width) => (
          <div key={width} className={styles.row}>
            <Bone width="2.75rem" height="2.75rem" />
            <span className={styles.lines}>
              <Bone width={width} />
              <Bone width="22%" height="0.625rem" />
            </span>
            <Bone width="5rem" height="1.25rem" />
          </div>
        ))}
      </div>
    </div>
  );
}

// The shape of the page editor while it loads.
export function StudioSkeleton() {
  return (
    <div className={styles.studio} data-studio="" aria-busy="true" aria-label="Loading the editor">
      <ScreenLayout layout="studio" />
      <ScreenLayout layout="ownHeader" />
      <div className={styles.studioBar}>
        <Bone width="4rem" />
        <Bone width="10rem" height="1.5rem" />
        <span className={styles.spacer} />
        <Bone width="8rem" height="2.25rem" />
        <Bone width="6rem" height="2.25rem" />
        <Bone width="6rem" height="2.25rem" />
      </div>
      <div className={styles.studioBody}>
        <div className={styles.studioPage}>
          <Bone width="100%" height="2.5rem" />
          <Bone width="100%" height="22rem" />
          <Bone width="60%" height="1.5rem" />
          <Bone width="100%" height="10rem" />
        </div>
        <div className={styles.studioPanel}>
          <Bone width="10rem" height="1.25rem" />
          {ROW_WIDTHS.map((width) => (
            <Bone key={width} width={width === '33%' ? '70%' : '100%'} height="2.5rem" />
          ))}
        </div>
      </div>
    </div>
  );
}

// The whole admin, menu included, before anything is ready.
export function ShellSkeleton() {
  return (
    <div className={styles.shell} aria-busy="true" aria-label="Loading">
      <div className={styles.shellSide}>
        <Bone width="8rem" height="1.75rem" />
        <Bone width="100%" height="2.5rem" />
        {ROW_WIDTHS.map((width) => (
          <Bone key={width} width={width === '52%' ? '60%' : '75%'} />
        ))}
      </div>
      <div className={styles.shellMain}>
        <ListSkeleton />
      </div>
    </div>
  );
}
