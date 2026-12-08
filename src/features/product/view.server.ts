import 'server-only';
import {
  isInStock,
  type ColourOffer,
  type Product,
  type ProductVariant,
  type SampleOffer,
} from '@/api-client';
import type { StockStatusProps } from '@/ui/StockStatus/StockStatus';
import { getRanges, rangeForProduct, rangePath } from '@/features/catalogue';
import type { BasketExtra } from '@/features/checkout';
import { getProductSampleOffers } from '@/features/samples';
import { brandOf } from '@/lib/brands';
import type { BreadcrumbItem } from '@/lib/seo';
import { slugify } from '@/lib/slug';
import { salesProfile, soldAsFor, type SalesProfile } from '@/lib/sold-as';
import { productPath } from '@/lib/urls/keyword-map';
import type { ProductContent, ProductPhoto } from './content';
import { photosFor } from './gallery';
import { getColours, getCompanions, getProduct, getProductContent } from './loaders.server';
import { packPricing, type PackPricing } from './pricing';
import { optionGroups, resolveSelection, type OptionGroup } from './selection';

type Params = Record<string, string | string[] | undefined>;

export interface ColourView {
  label: string;
  required: boolean;
  options: { id: string; name: string; hex: string }[];
  selected: string | null;
}

export interface ProductView {
  product: Product;
  variant: ProductVariant | null;
  brand: string | null;
  breadcrumbs: BreadcrumbItem[];
  photos: ProductPhoto[];
  pricing: PackPricing | null;
  stock: StockStatusProps;
  options: OptionGroup[];
  colours: ColourView | null;
  extras: BasketExtra[];

  samples: SampleOffer[];
  content: ProductContent;
  profile: SalesProfile;
  path: string;
}

const weeks = (days: number) => Math.max(1, Math.round(days / 7));

// "Made to order, dispatched in 2–3 weeks" from the lead time set on the product, in days.
export function leadTimeText(leadTime: Product['leadTime']): string | null {
  if (!leadTime) return null;
  const { minDays, maxDays } = leadTime;
  if (maxDays < 14) return minDays === maxDays ? `${maxDays} days` : `${minDays}–${maxDays} days`;
  const [low, high] = [weeks(minDays), weeks(maxDays)];
  return low === high ? `about ${high} weeks` : `${low}–${high} weeks`;
}

// Something we don't sell online is bought from a stockist, so it is never "out of stock" here.
export const FROM_STOCKIST: StockStatusProps = {
  level: 'in-stock',
  label: 'Available from stockist',
};

function stockOf(
  variant: ProductVariant | null,
  { leadTime, sellOnline }: Pick<Product, 'leadTime' | 'sellOnline'>,
): StockStatusProps {
  if (!sellOnline) return FROM_STOCKIST;
  if (!variant) return { level: 'out-of-stock', label: 'Not available online yet' };
  if (isInStock(variant)) return { level: 'in-stock', label: `${variant.stock.quantity} in stock` };
  if (!variant.stock.managed && !leadTime)
    return { level: 'in-stock', label: 'Available to order' };
  if (!variant.stock.managed || variant.stock.backorder) {
    const wait = leadTimeText(leadTime);
    return {
      level: 'made-to-order',
      label: wait ? `Made to order, dispatched in ${wait}` : 'Made to order',
    };
  }
  return { level: 'out-of-stock', label: 'Out of stock' };
}

// A colour set opens on the colour asked for with ?colour=. When a colour must be chosen,
// nothing is picked for the shopper, so nobody orders a colour by accident; otherwise it opens
// on the first colour.
// A made-to-measure product's finish is picked in its calculator, not as an option, so its
// colours are fetched for the finish that offers them and shown once that finish is picked.
function colourQuery(product: Product, variant: { options: Record<string, string> }) {
  const choice = product.colourChoice;
  return product.madeToMeasure && choice?.option && choice.value
    ? { [choice.option]: choice.value }
    : variant.options;
}

function colourView(
  offer: ColourOffer | null,
  product: Product,
  asked: string | null,
): ColourView | null {
  if (!offer || offer.colours.length === 0) return null;
  const wanted =
    offer.colours.find((colour) => slugify(colour.name) === asked) ??
    (offer.required ? null : offer.colours[0]);
  return {
    label: product.colourChoice?.label ?? 'Colour',
    required: offer.required,
    options: offer.colours.map(({ id, name, hex }) => ({ id, name, hex })),
    selected: wanted?.id ?? null,
  };
}

// A colour with no photo of its own yet shows its swatch rather than a stand-in from another
// product, so nobody sees the wrong paving on a colour's page.
function withSwatchIfBare(photos: ProductPhoto[], product: Product, colour: string | undefined) {
  if (photos.length > 0 || !colour) return photos;
  const swatch = product.options.find((option) => option.title === 'Colour')?.swatches?.[colour];
  return swatch
    ? [{ src: swatch, alt: `${product.title}, ${colour}`, width: 800, height: 800 }]
    : photos;
}

// `shown` is a product as staff see it in the editor's preview, before it is on the shop.
export async function getProductView(
  handle: string,
  params: Params,
  shown?: Product,
): Promise<ProductView | null> {
  const product = shown ?? (await getProduct(handle));
  if (!product) return null;

  const [content, ranges] = await Promise.all([getProductContent(handle), getRanges()]);
  const selection = resolveSelection(product, params);
  const { variant } = selection;
  const [offer, companions, samples] = await Promise.all([
    product.colourChoice && variant ? getColours(product, colourQuery(product, variant)) : null,
    getCompanions(content),
    getProductSampleOffers(handle),
  ]);
  const colours = colourView(offer, product, selection.colourParam);
  const colourName = colours?.options.find((colour) => colour.id === colours.selected)?.name;
  const range = rangeForProduct(ranges, product);
  const path = productPath(product.handle);

  return {
    product,
    variant,
    brand: brandOf(product.title, product.brand),
    breadcrumbs: [
      { name: 'Home', path: '/' },
      ...(range ? [{ name: range.name, path: rangePath(range) }] : []),
      { name: product.title, path },
    ],
    photos: withSwatchIfBare(
      photosFor(
        content.photos,
        {
          size: variant?.options.Size,
          finish: variant?.options.Finish,
          colour: variant?.options.Colour ?? colourName,
          options: {
            ...(colourName && { Colour: colourName }),
            ...variant?.options,
          },
        },
        variant ?? { title: product.title },
        product.title,
      ),
      product,
      variant?.options.Colour,
    ),
    pricing: variant ? packPricing(variant) : null,
    stock: stockOf(variant, product),
    options: optionGroups(product, selection),
    colours,
    extras: companions.map(({ product: extra, variants, reason }) => ({
      key: extra.handle,
      name: extra.title,
      reason,
      choices: variants.map((choice) => ({
        variantId: choice.id,
        label: choice.title,
        pricePence: choice.priceIncVat ? Math.round(choice.priceIncVat.amount * 100) : null,
        coverageM2: choice.coverageM2 ?? null,
      })),
    })),
    samples,
    content,
    profile: salesProfile(soldAsFor(content.soldAs, product)),
    path,
  };
}
