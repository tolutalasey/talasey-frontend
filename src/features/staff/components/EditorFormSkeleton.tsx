import styles from './Skeleton.module.css';

const Bone = ({ width, height }: { width: string; height: string }) => (
  <span className={styles.bone} style={{ width, height }} />
);

// The shape of a product editor while it loads: header, photos, then the form beside a side panel.
export function EditorFormSkeleton() {
  return (
    <div className={styles.page} aria-busy="true" aria-label="Loading the product">
      <div className={styles.header}>
        <Bone width="18rem" height="1.75rem" />
      </div>
      <div className={styles.formBody}>
        <div className={styles.panel}>
          <div className={styles.photoGrid}>
            <Bone width="100%" height="100%" />
            {Array.from({ length: 6 }, (_, index) => (
              <Bone key={index} width="100%" height="9rem" />
            ))}
          </div>
        </div>
        <div className={styles.panel}>
          <div className={styles.photoGrid}>
            <Bone width="100%" height="3rem" />
          </div>
        </div>
      </div>
    </div>
  );
}
