import Image from 'next/image';
import NextLink from 'next/link';
import type { HomeLink } from '../content';
import styles from './HomeSections.module.css';

export interface NewsItem {
  title: string;
  topic: string;
  summary: string;
  href: string;
  photo: { src: string; alt: string } | null;
}

interface Props {
  eyebrow: string;
  heading: string;
  intro: string;
  action: HomeLink;
  items: NewsItem[];
}

export function LatestNews({ eyebrow, heading, intro, action, items }: Props) {
  if (items.length === 0) return null;
  return (
    <section className={styles.section} aria-labelledby="news-title">
      <div className={styles.newsHead}>
        <div className={`${styles.head} ${styles.centred}`}>
          <p className="eyebrow">{eyebrow}</p>
          <h2 id="news-title">{heading}</h2>
          {intro && <p className={styles.intro}>{intro}</p>}
        </div>
        <NextLink href={action.href} className={styles.pill}>
          {action.label}
        </NextLink>
      </div>
      <ul className={styles.news}>
        {items.map((item) => (
          <li key={item.href} className={styles.newsCard}>
            <div className={styles.newsPhoto}>
              {item.photo && (
                <Image src={item.photo.src} alt="" fill sizes="(min-width: 64rem) 33vw, 100vw" />
              )}
            </div>
            <p className="eyebrow">{item.topic}</p>
            <h3>
              <NextLink href={item.href} className={styles.tileLink}>
                {item.title}
              </NextLink>
            </h3>
            <p className={styles.newsSummary}>{item.summary}</p>
            <span className={styles.pill} aria-hidden="true">
              Read article
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
