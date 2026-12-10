import 'server-only';
import {
  isAvailable,
  photoShowsList,
  type ColourOffer,
  type Product,
  type ProductVariant,
} from '@/api-client';
import { cacheLife, cacheTag } from 'next/cache';
import { cacheTags } from '@/lib/cache-tags';
import { getCatalog, orEmpty } from '@/lib/commerce';
import { publishedContent } from '@/lib/content';
import { extrasFor, type ProductContent, type ProductExtras } from './content';
import { pageColours } from '@/lib/product-colours';
import { oldWordingFor, type OldProductPage } from './old-wording';
import oldPages from './old-product-wording.json';

export async function getProduct(handle: string): Promise<Product | null> {
  'use cache: remote';
  cacheTag(cacheTags.products, cacheTags.product(handle));
  cacheLife('hours');

  return getCatalog().getProductByHandle(handle);
}

export async function getProductHandles(): Promise<string[]> {
  'use cache: remote';
  cacheTag(cacheTags.products);
  cacheLife('hours');

  return orEmpty(() => getCatalog().listProductHandles());
}

export async function getColours(
  product: Pick<Product, 'id' | 'handle'>,
  options: Record<string, string>,
): Promise<ColourOffer | null> {
  'use cache: remote';
  cacheTag(cacheTags.products, cacheTags.product(product.handle));
  cacheLife('hours');

  return getCatalog().getColours(product.id, options);
}

// Photos come from the product in /admin; "complete the job", documents, features and warranty
// from its "Product extras" in /content, or else the words copied from the current site.
export async function getProductContent(handle: string): Promise<ProductContent> {
  'use cache: remote';
  cacheTag(
    cacheTags.products,
    cacheTags.product(handle),
    cacheTags.productContent(handle),
    cacheTags.productExtras,
  );
  cacheLife('days');

  const product = await getProduct(handle).catch(() => null);
  const photos = (product?.images ?? []).map((image) => ({
    src: image.url,
    alt: image.alt,
    width: image.width ?? 1200,
    height: image.height ?? 900,
    shows: photoShowsList(image.shows),
    size: image.size ?? null,
    finish: image.finish ?? null,
    colour: image.colour ?? null,
  }));
  const oldWording = product
    ? oldWordingFor(handle, pageColours(product.options), oldPages as OldProductPage[])
    : null;
  const extras = extrasFor(
    handle,
    await publishedContent('product-extras'),
    oldWording ? [oldWording] : [],
  );
  return { ...extras, photos };
}

// The products staff chose under "You may also need", in their order, if they are on the shop.
export async function getChosenExtras(handle: string): Promise<Product[]> {
  const content = await getProductContent(handle);
  const found = await Promise.all(content.completeTheJob.map((pick) => getProduct(pick.handle)));
  return found.filter(
    (product): product is Product => product !== null && product.handle !== handle,
  );
}

export interface Companion {
  product: Product;
  // The versions that can be bought now, cheapest first.
  variants: ProductVariant[];
  reason: string;
}

// The products in "complete the job", each with the versions that can be bought online. Products
// with none are left out.
export async function getCompanions(content: ProductContent): Promise<Companion[]> {
  const found = await Promise.all(
    content.completeTheJob.map(async ({ handle, reason }) => {
      const product = await getProduct(handle);
      const variants = (product?.variants ?? [])
        .filter((candidate) => candidate.priceIncVat && isAvailable(candidate))
        .sort((a, b) => (a.priceIncVat?.amount ?? 0) - (b.priceIncVat?.amount ?? 0));
      return product && variants.length > 0 ? [{ product, variants, reason }] : [];
    }),
  );
  return found.flat();
}

// The words copied from the current site for a product, before anyone saves its own.
export const builtInProductWords = (
  handle: string,
  options: { title: string; values: string[] }[],
): ProductExtras | null =>
  oldWordingFor(handle, pageColours(options), oldPages as OldProductPage[]);
