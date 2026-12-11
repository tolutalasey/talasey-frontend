import NextLink from 'next/link';
import type { HomeContent } from '../content';
import styles from './HomeSections.module.css';

type Props = Pick<HomeContent, 'stepsEyebrow' | 'stepsHeading' | 'stepsIntro' | 'steps'>;

export function PlanningSteps({ stepsEyebrow, stepsHeading, stepsIntro, steps }: Props) {
  if (steps.length === 0) return null;
  return (
    <section className={`${styles.band} ${styles.sandBand}`} aria-labelledby="steps-title">
      <div className={`${styles.head} ${styles.centred}`}>
        <p className="eyebrow">{stepsEyebrow}</p>
        <h2 id="steps-title">{stepsHeading}</h2>
        {stepsIntro && <p className={styles.intro}>{stepsIntro}</p>}
      </div>
      <ol className={styles.steps}>
        {steps.map((step, index) => (
          <li key={step.title}>
            <span className={styles.stepNumber} aria-hidden="true">
              {String(index + 1).padStart(2, '0')}
            </span>
            <h3>{step.title}</h3>
            <ul className={styles.stepLinks}>
              {step.links.map((link) => (
                <li key={link.href}>
                  <NextLink href={link.href} className={styles.pill}>
                    {link.label}
                  </NextLink>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
    </section>
  );
}
