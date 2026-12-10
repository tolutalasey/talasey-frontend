'use client';

import { Fragment, useDeferredValue, useState, type MouseEvent, type ReactNode } from 'react';
import { SearchIcon } from './icons';
import { Pager, pageOf } from './Pager';
import styles from './Staff.module.css';
import { useListParams } from './useListParams';

export interface LiveRow {
  id: string;
  // The words a search looks through, such as a product's name, web address and SKUs.
  text: string;
  // What the tabs and filters match, like "show:live" or "category:<id>".
  tags: string[];
  node: ReactNode;
}

export interface LiveTab {
  // "all" shows every row.
  key: string;
  label: string;
}

export interface LiveFilter {
  param: string;
  label: string;
  allLabel: string;
  options: { value: string; label: string }[];
}

interface Props {
  label: string;
  rows: LiveRow[];
  tabs?: LiveTab[];
  filters?: LiveFilter[];
  search: { param: string; label: string; placeholder: string };
  pageSize: number;
  noRows: ReactNode;
  noMatch: ReactNode;
}

const ALL = 'all';

const wordsOf = (query: string) => query.toLowerCase().split(/\s+/).filter(Boolean);

// A staff list that tabs, filters, searches and pages in the browser as you type or click.
export function LiveList({
  label,
  rows,
  tabs,
  filters = [],
  search,
  pageSize,
  noRows,
  noMatch,
}: Props) {
  const params = useListParams();
  const [query, setQuery] = useState(params.get(search.param) ?? '');
  const words = wordsOf(useDeferredValue(query));
  const asked = params.get('show');
  const tab = tabs?.find((each) => each.key === asked)?.key ?? ALL;
  const chosen = filters.flatMap((filter) => {
    const value = params.get(filter.param);
    return value ? [`${filter.param}:${value}`] : [];
  });

  const filtered = rows.filter((row) => chosen.every((tag) => row.tags.includes(tag)));
  const inTab = (key: string, row: LiveRow) => key === ALL || row.tags.includes(`show:${key}`);
  const lowered = new Map(rows.map((row) => [row.id, row.text.toLowerCase()]));
  const matching = filtered.filter(
    (row) => inTab(tab, row) && words.every((word) => lowered.get(row.id)?.includes(word)),
  );
  const page = pageOf(params.get('page'), matching.length, pageSize);
  const shown = matching.slice((page - 1) * pageSize, page * pageSize);

  const go = (changes: Record<string, string | null>) => (event: MouseEvent) => {
    event.preventDefault();
    params.set(changes);
  };

  if (rows.length === 0) return <section className={styles.panel}>{noRows}</section>;

  return (
    <section className={`${styles.panel} ${styles.flush}`} aria-label={label}>
      <div className={styles.toolbar}>
        {tabs && (
          <nav aria-label="Show" className={styles.tabs}>
            {tabs.map((each) => {
              const changes = { show: each.key === ALL ? null : each.key, page: null };
              return (
                <a
                  key={each.key}
                  href={params.hrefFor(changes)}
                  onClick={go(changes)}
                  aria-current={each.key === tab ? 'page' : undefined}
                >
                  {each.label}
                  <span className={styles.tabCount}>
                    {filtered.filter((row) => inTab(each.key, row)).length}
                  </span>
                </a>
              );
            })}
          </nav>
        )}
        <div role="search" className={styles.filters}>
          {filters.map((filter) => (
            <select
              key={filter.param}
              value={params.get(filter.param) ?? ''}
              aria-label={filter.label}
              className={styles.filterSelect}
              onChange={(event) =>
                params.set({ [filter.param]: event.currentTarget.value || null, page: null })
              }
            >
              <option value="">{filter.allLabel}</option>
              {filter.options.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          ))}
          <span className={styles.search}>
            <SearchIcon />
            <input
              type="search"
              value={query}
              onChange={(event) => {
                setQuery(event.currentTarget.value);
                params.set({
                  [search.param]: event.currentTarget.value.trim() || null,
                  page: null,
                });
              }}
              placeholder={search.placeholder}
              aria-label={search.label}
            />
          </span>
        </div>
      </div>
      {shown.length === 0 ? (
        noMatch
      ) : (
        <ul className={styles.list}>
          {shown.map((row) => (
            <Fragment key={row.id}>{row.node}</Fragment>
          ))}
        </ul>
      )}
      <Pager
        page={page}
        pageSize={pageSize}
        total={matching.length}
        href={(next) => params.hrefFor({ page: next > 1 ? String(next) : null })}
        onPage={(next) => params.set({ page: next > 1 ? String(next) : null })}
      />
    </section>
  );
}
