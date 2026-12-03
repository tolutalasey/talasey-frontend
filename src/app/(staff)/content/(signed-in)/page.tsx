import type { Metadata } from 'next';
import NextLink from 'next/link';
import { contentMenu, PageFinder } from '@/features/content-editor';
import { ChevronRightIcon, PageHeader, RocketIcon, staffStyles as styles } from '@/features/staff';
import { contentTypes } from './types.server';

export const metadata: Metadata = { title: 'Content' };

export default async function ContentHome() {
  const types = await contentTypes();
  const canPublish = types.some((type) => type.canPublish);
  return (
    <>
      <PageHeader
        title="Content"
        description="Every page on the site, by kind of page. Save drafts as you go; the site keeps showing the published version until it is published again."
        actions={
          canPublish && (
            <NextLink href="/content/releases/" className={styles.secondaryLink}>
              <RocketIcon />
              Releases
            </NextLink>
          )
        }
      />
      <div className={styles.stack}>
        <PageFinder types={types} />
        {contentMenu(types).map((group) => (
          <section
            key={group.label}
            aria-labelledby={`group-${group.label}`}
            className={styles.group}
          >
            <h2 id={`group-${group.label}`} className={styles.asideTitle}>
              {group.label}
            </h2>
            <ul className={styles.tiles}>
              {group.items.map((item) => (
                <li key={item.href} className={styles.tile}>
                  <span className={styles.tileIcon}>{item.icon}</span>
                  <span className={styles.tileBody}>
                    <h3>
                      <NextLink href={item.href}>{item.label}</NextLink>
                    </h3>
                    <p>{item.text}</p>
                  </span>
                  <ChevronRightIcon className={styles.arrow} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
