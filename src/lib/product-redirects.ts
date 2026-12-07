import { MERGED_PRODUCTS } from './merged-products';
import { colourFromSlug, colourPath } from './product-colours';

interface Option {
  title: string;
  values: string[];
}

export type ProductOptions = (handle: string) => Promise<Option[] | null>;

const PRODUCT_PAGE = /^\/products\/([^/]+)\/?$/;

function withQuery(path: string, from: URL, without?: string) {
  const to = new URL(path, from);
  from.searchParams.forEach((value, key) => {
    if (key !== without) to.searchParams.append(key, value);
  });
  return to;
}

// Old product addresses, answered with a real redirect before the page starts to stream: a
// listing merged into another opens on its colour, and ?colour= on a range's own page goes to
// that colour's page. The rest of the query string comes along.
export function productRedirects(optionsOf: ProductOptions) {
  return async (url: URL): Promise<URL | null> => {
    const handle = url.pathname.match(PRODUCT_PAGE)?.[1];
    if (!handle) return null;
    const merged = MERGED_PRODUCTS[handle];
    if (merged) return withQuery(colourPath(merged.handle, merged.colour), url);
    const slug = url.searchParams.get('colour');
    if (!slug) return null;
    const options = await optionsOf(handle).catch(() => null);
    const colour = options && colourFromSlug(options, slug);
    return colour ? withQuery(colourPath(handle, colour), url, 'colour') : null;
  };
}
