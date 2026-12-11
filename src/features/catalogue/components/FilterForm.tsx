import type { FacetCount, Sort } from '@/features/search';
import type { CuratedTarget } from '@/lib/listing-href';
import { ChevronIcon, CloseIcon } from '@/ui/icons';
import { ApplyOnChange } from './ApplyOnChange';
import { FilterDrawer } from './FilterDrawer';
import styles from './Listing.module.css';

const SORT_LABELS: Record<Sort, string> = {
  relevance: 'Recommended',
  'price-low': 'Price, low to high',
  'price-high': 'Price, high to low',
  name: 'Name, A to Z',
};

// The filters named along the top of the products; every filter, and the sort, are in the drawer.
const ON_THE_BAR = ['type', 'colour', 'size', 'stock'];

interface FilterFormProps {
  action: string;
  facets: FacetCount[];
  sort: Sort;
  sorts?: Sort[];
  query?: string;
  applied: number;
  curated?: CuratedTarget[];
}

// A plain GET form, so filtering works without JavaScript and every filter state is a URL;
// with JavaScript it applies as soon as something changes. The filters sit in a drawer from the
// right, opened by "More Filters & Sort" or by a filter's name on the bar.
export function FilterForm({
  action,
  facets,
  sort,
  sorts = ['relevance', 'price-low', 'price-high', 'name'],
  query,
  applied,
  curated = [],
}: FilterFormProps) {
  const onTheBar = facets.filter((facet) => ON_THE_BAR.includes(facet.id));
  return (
    <form action={action} method="get" className={styles.filterBar} id="filters">
      {query !== undefined && <input type="hidden" name="q" value={query} />}
      {onTheBar.map((facet) => (
        <button
          key={facet.id}
          type="button"
          className={styles.barButton}
          data-open-filter={facet.id}
          hidden
        >
          {facet.label}
          <ChevronIcon width={14} height={14} />
        </button>
      ))}
      <details className={styles.drawer} id="filters-drawer">
        <summary className={styles.barButton}>
          More Filters &amp; Sort{applied > 0 && ` (${applied})`}
          <ChevronIcon width={14} height={14} />
        </summary>
        <div className={styles.scrim} data-close-filters="" />
        <div className={styles.drawerPanel} role="group" aria-labelledby="filters-heading">
          <div className={styles.drawerHead}>
            <h2 id="filters-heading">Filters &amp; Sort</h2>
            <button
              type="button"
              className={styles.drawerClose}
              aria-label="Close filters"
              data-close-filters=""
              hidden
            >
              <CloseIcon width={28} height={28} />
            </button>
          </div>
          <div className={styles.drawerBody}>
            <details className={styles.facet} data-filter="sort">
              <summary>
                Sort
                <ChevronIcon width={14} height={14} />
              </summary>
              <fieldset>
                <legend className={styles.hiddenLegend}>Sort by</legend>
                {sorts.map((value) => (
                  <label key={value} className={styles.option}>
                    <input type="radio" name="sort" value={value} defaultChecked={value === sort} />
                    <span>{SORT_LABELS[value]}</span>
                  </label>
                ))}
              </fieldset>
            </details>
            {facets.map((facet) => (
              <details
                key={facet.id}
                className={styles.facet}
                data-filter={facet.id}
                open={facet.values.some((value) => value.selected) || undefined}
              >
                <summary>
                  {facet.label}
                  <ChevronIcon width={14} height={14} />
                </summary>
                <fieldset>
                  <legend className={styles.hiddenLegend}>{facet.label}</legend>
                  {facet.values.map((value) => (
                    <label key={value.slug} className={styles.option}>
                      <input
                        type="checkbox"
                        name={facet.id}
                        value={value.slug}
                        defaultChecked={value.selected}
                      />
                      <span>
                        {value.label} <span className={styles.count}>({value.count})</span>
                      </span>
                    </label>
                  ))}
                </fieldset>
              </details>
            ))}
          </div>
          <button type="submit" className={styles.apply}>
            View results
          </button>
        </div>
      </details>
      <ApplyOnChange formId="filters" curated={curated} />
      <FilterDrawer drawerId="filters-drawer" formId="filters" />
    </form>
  );
}
