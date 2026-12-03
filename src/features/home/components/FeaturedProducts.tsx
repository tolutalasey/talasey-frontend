import NextLink from 'next/link';
import { ProductGrid } from '@/features/catalogue';
import type { SearchRecord } from '@/features/search';
import type { HomeLink } from '../content';
import styles from './HomeSections.module.css';

interface Props {
  eyebrow: string;
  heading: string;
  action: HomeLink;
  products: SearchRecord[];
}

export function FeaturedProducts({ eyebrow, heading, action, products }: Props) {
  if (products.length === 0) return null;
  return (
    <section className={styles.section} aria-labelledby="featured-title">
      <div className={styles.headRow}>
        <div className={styles.head}>
          <p className="eyebrow">{eyebrow}</p>
          <h2 id="featured-title">{heading}</h2>
        </div>
        <NextLink href={action.href} className="chip">
          {action.label}
        </NextLink>
      </div>
      <ProductGrid products={products} label={heading} />
    </section>
  );
}
