import Image from 'next/image';
import NextLink from 'next/link';
import { MotionToggle } from '@/ui/MotionToggle/MotionToggle';
import { heroScenes } from '../brand';
import { defaultRibbonWords, type HomeContent } from '../content';
import { HeroSlides } from './HeroSlides';
import styles from './HomeHero.module.css';

interface Props {
  content: HomeContent;
}

// The designer's split hero: the first photo holds the heading and buttons, the others take
// turns beside it, each linking to its range.
export function HomeHero({ content }: Props) {
  const [primary, secondary] = content.heroActions;
  const scenes = content.heroScenes.length > 0 ? content.heroScenes : heroScenes;
  const [lead] = scenes;
  const slides = scenes.length > 1 ? scenes.slice(1) : scenes;
  const words = content.ribbonWords.length > 0 ? content.ribbonWords : defaultRibbonWords;
  return (
    <section className={styles.hero} aria-labelledby="home-title" data-motion="">
      <div className={styles.split}>
        <div className={styles.lead}>
          {lead && (
            <Image
              src={lead.photo.src}
              alt={lead.photo.alt}
              fill
              sizes="(min-width: 64rem) 50vw, 100vw"
              priority
            />
          )}
          <div className={styles.panel}>
            <p className="eyebrow">{content.heroEyebrow}</p>
            <h1 id="home-title" className={styles.title}>
              {content.h1}
            </h1>
            <p className={styles.intro}>{content.intro}</p>
            <p className={styles.actions}>
              <NextLink href={primary.href} className="button-on-dark">
                {primary.label}
              </NextLink>
              <NextLink href={secondary.href} className="button-outline-on-dark">
                {secondary.label}
              </NextLink>
            </p>
          </div>
        </div>
        <HeroSlides scenes={slides} />
        <span className={`sticker ${styles.sticker}`} aria-hidden="true">
          {content.heroSticker}
        </span>
        <MotionToggle label="Pause the photos" tone="dark" className={styles.toggle} />
      </div>
      {!content.hideRibbon && words.length > 0 && (
        <div className={styles.ribbon} aria-hidden="true">
          <div className={styles.track}>
            {[...words, ...words].map((word, index) => (
              <span key={index}>{word}</span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
