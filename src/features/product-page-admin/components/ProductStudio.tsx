import type { ComponentProps, ReactNode } from 'react';
import NextLink from 'next/link';
import { ProductEditor, type AdminProduct } from '@/features/admin';
import { ExternalIcon } from '@/features/staff';
import { ScreenLayout } from '@/features/staff/client';
import styles from './ProductStudio.module.css';

const statusOf = (product: AdminProduct) =>
  !product.published
    ? { label: 'Not on the shop yet', tone: 'off' }
    : product.sellOnline
      ? { label: 'On the shop', tone: 'on' }
      : { label: 'On the shop, not sold online', tone: 'on' };

// A product's editor: its own header with the save button, then photos and the rest.
export function ProductStudio({
  notice,
  ...props
}: ComponentProps<typeof ProductEditor> & { notice?: ReactNode }) {
  const { product } = props;
  const status = statusOf(product);
  return (
    <div className={styles.page}>
      <ScreenLayout layout="ownHeader" />
      <header className={styles.head}>
        <NextLink href="/admin/products/" className={styles.back}>
          ‹ Products
        </NextLink>
        <h1 className={styles.title}>{product.title}</h1>
        <span className={styles.status} data-tone={status.tone}>
          {status.label}
        </span>
        <span className={styles.spacer} />
        {product.published && (
          <NextLink href={`/products/${product.handle}/`} target="_blank" className={styles.view}>
            View on the shop
            <ExternalIcon />
          </NextLink>
        )}
      </header>
      {notice}
      <div className={styles.body}>
        <ProductEditor {...props} saveBar={false} />
      </div>
    </div>
  );
}
