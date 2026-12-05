'use client';

import NextLink from 'next/link';
import { FormButton } from '@/ui/Button/FormButton';
import { useState } from 'react';
import { ChevronRightIcon, SearchIcon, staffStyles as styles } from '@/features/staff/client';
import { editLiveContent } from '../actions';

export interface FoundPage {
  title: string;
  kind: string;
  href?: string;
  live?: { type: string; key: string };
}

const MAX_SHOWN = 12;

const words = (value: string) => value.toLowerCase().split(/\s+/).filter(Boolean);

export function PageFinderSearch({ pages }: { pages: FoundPage[] }) {
  const [query, setQuery] = useState('');
  const terms = words(query);
  const found =
    terms.length === 0
      ? []
      : pages.filter((page) => {
          const text = `${page.title} ${page.kind}`.toLowerCase();
          return terms.every((term) => text.includes(term));
        });

  return (
    <section className={styles.panel} aria-labelledby="find-a-page">
      <h2 id="find-a-page" className={styles.asideTitle}>
        Find a page
      </h2>
      <div className={styles.search} role="search">
        <SearchIcon />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Page or product name, like porcelain or delivery"
          aria-label="Find a page"
        />
      </div>
      {terms.length > 0 && (
        <ul className={styles.list}>
          {found.slice(0, MAX_SHOWN).map((page) => (
            <li key={`${page.kind}-${page.title}`} className={styles.listRow}>
              <span className={styles.listMain}>
                {page.href ? (
                  <NextLink href={page.href} className={styles.listTitle}>
                    {page.title}
                  </NextLink>
                ) : (
                  <form action={editLiveContent}>
                    <input type="hidden" name="type" value={page.live?.type} />
                    <input type="hidden" name="key" value={page.live?.key} />
                    <FormButton className={`${styles.listTitle} ${styles.linkButton}`}>
                      {page.title}
                    </FormButton>
                  </form>
                )}
                <span className={styles.listSub}>{page.kind}</span>
              </span>
              <ChevronRightIcon className={styles.chev} />
            </li>
          ))}
          <li className={styles.listRow}>
            <span className={styles.listMain}>
              <NextLink
                href={`/admin/products/?search=${encodeURIComponent(query.trim())}`}
                className={styles.listTitle}
              >
                Search products for “{query.trim()}”
              </NextLink>
              <span className={styles.listSub}>
                {found.length > MAX_SHOWN
                  ? `${found.length - MAX_SHOWN} more pages match; add a word to narrow it down`
                  : 'Products are managed in the shop admin'}
              </span>
            </span>
            <ChevronRightIcon className={styles.chev} />
          </li>
        </ul>
      )}
    </section>
  );
}
