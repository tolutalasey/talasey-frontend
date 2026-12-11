'use client';

import Script from 'next/script';
import { useRef } from 'react';
import styles from './TrustpilotBadge.module.css';

const BUSINESS_UNIT = '5d5153a08a29290001d41600';
const MICRO_STAR = '5419b732fbfb950b10de65e5';
const PROFILE = 'https://uk.trustpilot.com/review/www.talasey.co.uk';
const BOOTSTRAP = 'https://widget.trustpilot.com/bootstrap/v5/tp.widget.bootstrap.min.js';

declare global {
  interface Window {
    Trustpilot?: { loadFromElement: (element: HTMLElement, forceReload?: boolean) => void };
  }
}

// Trustpilot's own badge, so the score and stars are always the live ones. Until it loads, or
// if it can't, a plain link to the reviews shows instead.
export function TrustpilotBadge({ theme = 'dark' }: { theme?: 'dark' | 'light' }) {
  const box = useRef<HTMLDivElement>(null);
  const draw = () => {
    if (box.current) window.Trustpilot?.loadFromElement(box.current, true);
  };
  return (
    <>
      <Script src={BOOTSTRAP} strategy="lazyOnload" onReady={draw} />
      <div
        ref={box}
        className={`trustpilot-widget ${styles.badge}`}
        data-locale="en-GB"
        data-template-id={MICRO_STAR}
        data-businessunit-id={BUSINESS_UNIT}
        data-style-height="24px"
        data-style-width="100%"
        data-theme={theme}
      >
        <a href={PROFILE} target="_blank" rel="noopener noreferrer" className={styles.fallback}>
          See our reviews on Trustpilot
        </a>
      </div>
    </>
  );
}
