'use client';

import Image from 'next/image';
import NextLink from 'next/link';
import { useEffect, useRef, useState } from 'react';
import type { HeroScene } from '../brand';
import styles from './HomeHero.module.css';

const HOLD = 6000;

// Stays put while the photos are paused, the visitor prefers less motion or the tab is hidden.
function stillNow(element: HTMLElement | null) {
  const paused = element
    ?.closest('[data-motion]')
    ?.querySelector<HTMLInputElement>('[data-motion-pause]')?.checked;
  return paused || document.hidden || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

// One photo at a time, with its topic and title over it, and dots to pick another.
export function HeroSlides({ scenes }: { scenes: HeroScene[] }) {
  const [shown, setShown] = useState(0);
  const frame = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scenes.length < 2) return;
    const timer = window.setInterval(() => {
      if (!stillNow(frame.current)) setShown((index) => (index + 1) % scenes.length);
    }, HOLD);
    return () => window.clearInterval(timer);
  }, [scenes.length]);

  return (
    <div className={styles.slides} ref={frame}>
      {scenes.map((scene, index) => (
        <NextLink
          key={scene.href + scene.title}
          href={scene.href}
          className={styles.slide}
          data-shown={index === shown || undefined}
          aria-hidden={index === shown ? undefined : true}
          tabIndex={index === shown ? undefined : -1}
        >
          <Image
            src={scene.photo.src}
            alt={scene.photo.alt}
            fill
            sizes="(min-width: 64rem) 50vw, 100vw"
          />
          <span className={styles.slideText}>
            <span className={styles.topic}>{scene.topic}</span>
            <span className={styles.slideTitle}>{scene.title}</span>
          </span>
        </NextLink>
      ))}
      {scenes.length > 1 && (
        <div className={styles.dots}>
          {scenes.map((scene, index) => (
            <button
              key={scene.href + scene.title}
              type="button"
              className={styles.dot}
              aria-label={`Show ${scene.title}`}
              aria-current={index === shown || undefined}
              onClick={() => setShown(index)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
