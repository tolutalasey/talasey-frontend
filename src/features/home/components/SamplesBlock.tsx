import Image from 'next/image';
import NextLink from 'next/link';
import { CheckIcon } from '@/ui/icons';
import { samplesPhoto } from '../brand';
import type { HomeContent } from '../content';
import styles from './HomeSections.module.css';

type Props = Pick<
  HomeContent,
  'samplesEyebrow' | 'samplesHeading' | 'samplesText' | 'samplesPoints' | 'samplesActions'
>;

// A photo running to the screen's edge beside the offer on grey.
export function SamplesBlock({
  samplesEyebrow,
  samplesHeading,
  samplesText,
  samplesPoints,
  samplesActions,
}: Props) {
  return (
    <section className={styles.samples} aria-labelledby="samples-title">
      <div className={styles.samplesPhoto}>
        <Image
          src={samplesPhoto.src}
          alt={samplesPhoto.alt}
          fill
          sizes="(min-width: 64rem) 50vw, 100vw"
        />
      </div>
      <div className={styles.samplesText}>
        <p className="eyebrow">{samplesEyebrow}</p>
        <h2 id="samples-title">{samplesHeading}</h2>
        {samplesText && <p>{samplesText}</p>}
        {samplesPoints.length > 0 && (
          <ul className={styles.ticks}>
            {samplesPoints.map((point) => (
              <li key={point}>
                <CheckIcon width={26} height={26} strokeWidth={2.5} aria-hidden="true" />
                {point}
              </li>
            ))}
          </ul>
        )}
        {samplesActions.length > 0 && (
          <div className={styles.samplesActions}>
            {samplesActions.map((action, index) => (
              <NextLink
                key={action.href}
                href={action.href}
                className={index === 0 ? styles.darkPill : styles.lightPill}
              >
                {action.label}
              </NextLink>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
