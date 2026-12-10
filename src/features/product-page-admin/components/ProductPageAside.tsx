import NextLink from 'next/link';
import { SaveButton, StaffForm, staffStyles as styles } from '@/features/staff';
import { duplicateProduct } from '../actions';
import type { ProductPageExtras } from '../types';

interface Props {
  productId: string;
  page: ProductPageExtras;
  form: string;
}

const DUPLICATE_FORM = 'duplicate-product';

export function ProductPageAside({ productId, page, form }: Props) {
  return (
    <>
      <section className={styles.panel} data-tab="details">
        <StaffForm id={DUPLICATE_FORM} action={duplicateProduct} redrawOnSave={false}>
          <h2 className={styles.asideTitle}>Duplicate</h2>
          <input type="hidden" name="id" value={productId} />
          <div className={styles.stack}>
            <p className={`${styles.muted} ${styles.small}`}>
              Makes a hidden copy with the same options, prices, photos and page words, ready to
              change. SKUs, barcodes and stock start empty.
            </p>
            <SaveButton
              form={DUPLICATE_FORM}
              label="Duplicate product"
              busyLabel="Copying…"
              variant="secondary"
            />
          </div>
        </StaffForm>
      </section>

      <section className={styles.panel} data-tab="selling">
        <h2 className={styles.asideTitle}>Homepage</h2>
        <label className={styles.switchRow}>
          <input
            type="checkbox"
            role="switch"
            name="featured"
            form={form}
            defaultChecked={page.featured}
            className={styles.switchInput}
          />
          <span className={styles.switchTrack} aria-hidden="true" />
          <span className={styles.switchText}>
            <strong>Feature on the homepage</strong>
            <span className={styles.switchOn}>Shown in Featured products.</span>
            <span className={styles.switchOff}>Not in Featured products.</span>
          </span>
        </label>
      </section>

      <section className={styles.panel} data-tab="words">
        <h2 className={styles.asideTitle}>Videos</h2>
        {page.videos.length > 0 ? (
          <ul className={styles.linkList}>
            {page.videos.map((video) => (
              <li key={video.href}>
                <NextLink href={video.href}>{video.title}</NextLink>
              </li>
            ))}
          </ul>
        ) : (
          <p className={`${styles.muted} ${styles.small}`}>No videos show on this page yet.</p>
        )}
        <p className={`${styles.muted} ${styles.small}`}>
          To add one, open the video in <NextLink href="/content/video/">Videos</NextLink> and add
          this product to it.
        </p>
      </section>
    </>
  );
}
