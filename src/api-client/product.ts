export interface Price {
  amount: number;
  currencyCode: string;
}

export interface VariantStock {
  // false means made to order: always available, never counted.
  managed: boolean;
  quantity: number | null;
  backorder: boolean;
}

export interface ProductVariant {
  id: string;
  title: string;
  sku: string | null;
  barcode: string | null;
  options: Record<string, string>;
  priceIncVat: Price | null;
  // The price before a clearance markdown; null when the option isn't reduced.
  wasPriceIncVat: Price | null;
  stock: VariantStock;
  coverageM2: number | null;
  weightKg: number | null;
  piecesPerPack: number | null;
  thicknessMm: number | null;
  // Set when the thickness varies, such as 8–12 mm: thicknessMm is then the thinnest.
  thicknessMaxMm: number | null;
  // For a project pack: what comes in it, one item each.
  packContents: string[];
  thumbnail: string | null;
}

export interface ProductOption {
  title: string;
  values: string[];
  // A small picture for each value, such as a colour swatch, by value.
  swatches?: Record<string, string>;
}

export interface ProductCategory {
  handle: string;
  name: string;
}

// From the master sheet: a colour set is offered when an option has a value, for example
// "Powder coat colour" when Finish is Powder Coated (page type 1B).
export interface ColourChoice {
  label: string;
  option: string | null;
  value: string | null;
  required: boolean;
}

export interface ProductImage {
  url: string;
  alt: string;
  width?: number | null;
  height?: number | null;
  // The options this photo shows, such as Colour: White and Colour: Grey; none suits every option.
  shows?: { option: string; value: string }[];
  // The size, finish and colour this photo shows; empty suits every one.
  size?: string | null;
  finish?: string | null;
  colour?: string | null;
}

export type PhotoShows = NonNullable<ProductImage['shows']>;

const isTag = (value: unknown): value is PhotoShows[number] =>
  typeof (value as PhotoShows[number] | null)?.option === 'string' &&
  typeof (value as PhotoShows[number] | null)?.value === 'string';

// A photo's tags as a list. A single tag, as saved before a photo could show several, is a list of one.
export const photoShowsList = (value: unknown): PhotoShows =>
  (Array.isArray(value) ? value : [value]).filter(isTag);

export type OfflineAction = 'stockist' | 'installer' | 'showroom';

// What a made-to-measure product asks for. The price comes from the server.
export interface Measurements {
  unit: 'mm' | 'cm';
  dimensions: { key: string; label: string; min: number; max: number; step: number }[];
  choices: { name: string; label: string; answers: string[] }[];
}

export interface Product {
  id: string;
  handle: string;
  title: string;
  subtitle: string | null;
  brand: string | null;
  description: string | null;
  thumbnail: string | null;
  madeToMeasure: boolean;
  measurements: Measurements | null;
  // Off: shown but not sold online; offlineAction says what the page offers instead.
  sellOnline: boolean;
  offlineAction: OfflineAction;
  // Lower first when sorted by Recommended.
  position: number;
  // 4 means the product is bought through a builder, like the pergolas.
  pageType: string | null;
  updatedAt: string | null;
  categories: ProductCategory[];
  options: ProductOption[];
  colourChoice: ColourChoice | null;
  variants: ProductVariant[];
  images?: ProductImage[];
  leadTime?: { minDays: number; maxDays: number } | null;
}

export interface Colour {
  id: string;
  name: string;
  hex: string;
  photoUrl: string | null;
}

export interface ColourOffer {
  required: boolean;
  colours: Colour[];
}

export function lowestPrice(product: Product): Price | null {
  return product.variants.reduce<Price | null>((lowest, variant) => {
    const price = variant.priceIncVat;
    if (!price) return lowest;
    return !lowest || price.amount < lowest.amount ? price : lowest;
  }, null);
}

export const onClearance = (product: Pick<Product, 'variants'>) =>
  product.variants.some((variant) => variant.wasPriceIncVat !== null);

export const isAvailable = ({ stock }: ProductVariant) =>
  !stock.managed || stock.backorder || (stock.quantity ?? 0) > 0;

export const isInStock = ({ stock }: ProductVariant) => stock.managed && (stock.quantity ?? 0) > 0;
