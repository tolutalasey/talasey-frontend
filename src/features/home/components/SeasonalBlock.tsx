import Image from 'next/image';
import NextLink from 'next/link';
import { seasonPhoto } from '../brand';
import type { SeasonalBlock as Block } from '../content';
import styles from './HomeSections.module.css';

export function SeasonalBlock({ block, eyebrow }: { block: Block; eyebrow: string }) {
  return (
    <section className={styles.section} aria-labelledby="season-title">
      <div className={styles.season}>
        <div className={styles.seasonPhoto}>
          <Image
            src={seasonPhoto.src}
            alt={seasonPhoto.alt}
            fill
            sizes="(min-width: 64rem) 55vw, 100vw"
          />
        </div>
        <div className={styles.seasonPanel}>
          <p className="eyebrow">{eyebrow}</p>
          <h2 id="season-title">{block.heading}</h2>
          <p>{block.text}</p>
          <NextLink href={block.action.href} className={styles.lightPill}>
            {block.action.label}
          </NextLink>
        </div>
      </div>
    </section>
  );
}
