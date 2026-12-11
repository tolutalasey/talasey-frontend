import Image from 'next/image';
import { TrustpilotBadge } from '@/ui/TrustpilotBadge/TrustpilotBadge';
import { whyPhoto } from '../brand';
import type { HomeContent } from '../content';
import styles from './HomeSections.module.css';

type Props = Pick<HomeContent, 'whyEyebrow' | 'whyHeading' | 'whyPoints' | 'whyStats'>;

// "25+" shows as 25 with a small raised +, as the designer drew the numbers.
function StatValue({ value }: { value: string }) {
  const [, number = value, rest = ''] = /^([\d.,]+[MK]?)(.*)$/.exec(value) ?? [];
  return (
    <>
      {number}
      {rest && <sup>{rest}</sup>}
    </>
  );
}

// A photo beside the heading on aubergine, then each number over the reason behind it.
export function WhyTalasey({ whyEyebrow, whyHeading, whyPoints, whyStats }: Props) {
  const columns = Array.from({ length: Math.max(whyPoints.length, whyStats.length) }, (_, i) => ({
    stat: whyStats[i],
    point: whyPoints[i],
  }));
  return (
    <section className={`${styles.band} ${styles.greyBand}`} aria-labelledby="why-title">
      <div className={styles.whyFeature}>
        <div className={styles.whyPhoto}>
          <Image
            src={whyPhoto.src}
            alt={whyPhoto.alt}
            fill
            sizes="(min-width: 64rem) 50vw, 100vw"
          />
        </div>
        <div className={styles.whyPanel}>
          <p className="eyebrow">{whyEyebrow}</p>
          <h2 id="why-title">{whyHeading}</h2>
          <TrustpilotBadge />
        </div>
      </div>
      {columns.length > 0 && (
        <ul className={styles.whyColumns}>
          {columns.map(({ stat, point }, index) => (
            <li key={stat?.label ?? point?.title ?? index}>
              {stat && (
                <p className={styles.stat}>
                  <span className={styles.statValue}>
                    <StatValue value={stat.value} />
                  </span>
                  <span className={styles.statLabel}>{stat.label}</span>
                </p>
              )}
              {point && (
                <>
                  <h3>{point.title}</h3>
                  <p>{point.text}</p>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
