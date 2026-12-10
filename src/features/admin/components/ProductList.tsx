import NextLink from 'next/link';
import {
  Badge,
  EmptyState,
  ImageIcon,
  LiveList,
  money,
  ProductsIcon,
  RowActions,
  SearchIcon,
  staffStyles as styles,
} from '@/features/staff';
import { deleteProductRow } from '../actions';
import { type Category, pageTypeName, type ProductSummary } from '../types';
import { categoryTree } from '../categories';

export type ProductView = 'all' | 'live' | 'hidden' | 'unpriced' | 'clearance';

export const PRODUCT_VIEWS: Record<
  ProductView,
  { label: string; keep: (product: ProductSummary) => boolean }
> = {
  all: { label: 'All', keep: () => true },
  live: { label: 'On the shop', keep: (product) => product.published },
  hidden: { label: 'Hidden', keep: (product) => !product.published },
  unpriced: { label: 'Missing prices', keep: (product) => product.unpriced > 0 },
  clearance: { label: 'Clearance', keep: (product) => product.reduced > 0 },
};

interface Props {
  products: ProductSummary[];
  categories: Category[];
}

const PAGE_SIZE = 40;

const updated = (iso: string) =>
  new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    timeZone: 'Europe/London',
  }).format(new Date(iso));

// Every product, ready to tab, filter by category and search by name, web address or SKU as
// staff type: the whole list is already on the page.
export function ProductList({ products, categories }: Props) {
  const categoryName = new Map(categories.map((item) => [item.id, item.name]));
  const tree = categoryTree(categories);
  const parentOf = new Map(categories.map((item) => [item.id, item.parentId]));
  // A product's category and every category above it, so picking "Paving" also finds porcelain.
  const containing = (id: string | null): string[] =>
    id ? [id, ...containing(parentOf.get(id) ?? null)] : [];

  return (
    <LiveList
      label="Products"
      pageSize={PAGE_SIZE}
      tabs={(Object.keys(PRODUCT_VIEWS) as ProductView[]).map((key) => ({
        key,
        label: PRODUCT_VIEWS[key].label,
      }))}
      filters={[
        {
          param: 'category',
          label: 'Category',
          allLabel: 'All categories',
          options: tree.map(({ category, depth }) => ({
            value: category.id,
            label: `${'\u2003'.repeat(depth)}${category.name}`,
          })),
        },
      ]}
      search={{ param: 'search', label: 'Find a product', placeholder: 'Name, web address or SKU' }}
      noRows={
        <EmptyState icon={<ProductsIcon />} title="Nothing here yet">
          Add a product with the button at the top of the page.
        </EmptyState>
      }
      noMatch={
        <EmptyState icon={<SearchIcon />} title="No products match">
          Check the spelling, search by SKU instead, or try another tab or category.
        </EmptyState>
      }
      rows={products.map((product) => ({
        id: product.id,
        text: [product.title, product.handle, ...product.skus].join(' '),
        tags: [
          ...(Object.keys(PRODUCT_VIEWS) as ProductView[])
            .filter((key) => PRODUCT_VIEWS[key].keep(product))
            .map((key) => `show:${key}`),
          ...containing(product.categoryId).map((id) => `category:${id}`),
        ],
        node: (
          <li className={styles.listRow}>
            {product.thumbnail ? (
              // eslint-disable-next-line @next/next/no-img-element -- staff thumbnails, never on the shop
              <img src={product.thumbnail} alt="" className={styles.thumb} />
            ) : (
              <span className={styles.thumb}>
                <ImageIcon />
              </span>
            )}
            <span className={styles.listMain}>
              <NextLink href={`/admin/products/${product.id}/`} className={styles.listTitle}>
                {product.title}
              </NextLink>
              <span className={styles.listSub}>
                {product.variantCount} {product.variantCount === 1 ? 'option' : 'options'}
                {` · ${pageTypeName(product.pageType)}`}
                {product.categoryId && ` · ${categoryName.get(product.categoryId) ?? ''}`} · Updated{' '}
                {updated(product.updatedAt)}
              </span>
            </span>
            <span className={styles.listEnd}>
              {!product.sellOnline && <Badge tone="neutral">Not sold online</Badge>}
              {product.reduced > 0 && <Badge tone="good">Clearance</Badge>}
              {product.unpriced > 0 && <Badge tone="warn">{product.unpriced} unpriced</Badge>}
              <Badge tone={product.published ? 'good' : 'neutral'}>
                {product.published ? 'On the shop' : 'Hidden'}
              </Badge>
              <span className={styles.money}>
                {product.priceFromPence === null ? '—' : `from ${money(product.priceFromPence)}`}
              </span>
              <RowActions
                name={product.title}
                editHref={`/admin/products/${product.id}/`}
                remove={deleteProductRow}
                fields={{ id: product.id, confirm: 'on' }}
              />
            </span>
          </li>
        ),
      }))}
    />
  );
}
