import NextLink from 'next/link';
import { productCard } from '@/features/catalogue';
import type { SearchRecord } from '@/features/search';
import { ProductCard } from '@/ui/ProductCard/ProductCard';
import type { HomeLink } from '../content';
import { Carousel } from './Carousel';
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
      <div className={`${styles.head} ${styles.centred}`}>
        <p className="eyebrow">{eyebrow}</p>
        <h2 id="featured-title">{heading}</h2>
        <NextLink href={action.href} className="chip">
          {action.label}
        </NextLink>
      </div>
      <Carousel label={heading}>
        {products.map((product) => (
          <li key={product.id}>
            <ProductCard {...productCard(product)} />
          </li>
        ))}
      </Carousel>
    </section>
  );
}
