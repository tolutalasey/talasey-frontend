'use client';

import Image from 'next/image';
import NextLink from 'next/link';
import { useState } from 'react';
import styles from './SiteChrome.module.css';

export interface MenuLink {
  label: string;
  href: string;
  image: string;
  // Smaller links listed under this one, like the paving types under Paving.
  children?: { label: string; href: string }[];
}

interface Feature {
  image: string;
  heading: string;
  href: string;
}

interface MenuPanelProps {
  links: MenuLink[];
  feature: Feature;
  // The word before a group's name on the photo, such as Explore.
  verb: string;
}

// Drops below the header across the full width: each group's name in bold with its links under
// it, flowing into columns, and a photo to the side. The photo shows the group under the
// pointer, or in focus, and goes back to the first group after.
export function MenuPanel({ links, feature, verb }: MenuPanelProps) {
  const [active, setActive] = useState<MenuLink | null>(null);
  const shown: Feature = active
    ? { image: active.image, heading: active.label, href: active.href }
    : feature;

  return (
    <div className={styles.panel}>
      <div className={styles.panelInner} onPointerLeave={() => setActive(null)}>
        <ul className={styles.menuList}>
          {links.map((link) => (
            <li key={link.href + link.label} className={styles.menuGroup}>
              <NextLink
                href={link.href}
                className={styles.groupLink}
                onPointerEnter={() => setActive(link)}
                onFocus={() => setActive(link)}
              >
                {link.label}
              </NextLink>
              {link.children && link.children.length > 0 && (
                <ul className={styles.subList}>
                  {link.children.map((child) => (
                    <li key={child.href + child.label}>
                      <NextLink
                        href={child.href}
                        onPointerEnter={() => setActive(link)}
                        onFocus={() => setActive(link)}
                      >
                        {child.label}
                      </NextLink>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
        <NextLink href={shown.href} className={styles.feature}>
          {[feature, ...links].map((item) => (
            <Image
              key={item.image + item.href}
              src={item.image}
              alt=""
              fill
              sizes="(min-width: 64rem) 32vw, 100vw"
              data-shown={item.image === shown.image || undefined}
            />
          ))}
          <strong className={styles.featureHeading}>
            {verb} {shown.heading}
          </strong>
        </NextLink>
      </div>
    </div>
  );
}
