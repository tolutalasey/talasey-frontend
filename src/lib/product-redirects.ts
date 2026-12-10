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
// listing merged into another opens on its colour, unless the old address has a product of its
// own again or the combined listing isn't on the shop, and ?colour= on a range's own page goes to
// that colour's page. The rest of the query string comes along.
export function productRedirects(optionsOf: ProductOptions) {
  return async (url: URL): Promise<URL | null> => {
    const handle = url.pathname.match(PRODUCT_PAGE)?.[1];
    if (!handle) return null;
    const options = await optionsOf(handle).catch(() => null);
    const merged = MERGED_PRODUCTS[handle];
    if (merged && !options) {
      const combined = await optionsOf(merged.handle).catch(() => null);
      return combined ? withQuery(colourPath(merged.handle, merged.colour), url) : null;
    }
    const slug = url.searchParams.get('colour');
    if (!slug) return null;
    const colour = options && colourFromSlug(options, slug);
    return colour ? withQuery(colourPath(handle, colour), url, 'colour') : null;
  };
}
