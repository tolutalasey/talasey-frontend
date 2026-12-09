import { isAvailable, isInStock, type Product, type ProductVariant } from '@/api-client';
import { slugify } from '@/lib/slug';

type Params = Record<string, string | string[] | undefined>;

export const optionParam = (title: string) => slugify(title);

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

const COLOUR = 'Colour';

export interface Selection {
  variant: ProductVariant | null;
  options: Record<string, string>;
  // The colour set swatch asked for with ?colour=, when the product has no Colour option.
  colourParam: string | null;
}

// Prefer what can be bought now: priced and in stock, then priced and made to order.
const stockRank = (variant: ProductVariant) =>
  (variant.priceIncVat ? 0 : 3) + (isInStock(variant) ? 0 : isAvailable(variant) ? 1 : 2);

const best = (variants: ProductVariant[]) =>
  [...variants].sort((a, b) => stockRank(a) - stockRank(b))[0] ?? null;

// The colour to open on: the one asked for, even before it can be bought, so its own page shows
// its own photos and words; otherwise the first colour in stock, then the first that can be
// ordered (PRD section 6, ?colour=).
function openingColour(product: Product, asked: string | undefined): string | undefined {
  const colours = product.options.find((option) => option.title === COLOUR)?.values ?? [];
  const variantsIn = (colour: string) =>
    product.variants.filter((variant) => variant.options[COLOUR] === colour);
  const wanted = colours.find((colour) => slugify(colour) === asked);
  if (wanted) return wanted;
  return (
    colours.find((colour) => variantsIn(colour).some(isInStock)) ??
    colours.find((colour) => variantsIn(colour).some(isAvailable)) ??
    colours[0]
  );
}

// Picks the variant for the options in the URL, keeping as many of them as can go together.
export function resolveSelection(product: Product, params: Params): Selection {
  const asked = new Map<string, string>();
  for (const option of product.options) {
    const slug = first(params[optionParam(option.title)]);
    const value =
      option.title === COLOUR
        ? openingColour(product, slug)
        : option.values.find((candidate) => slugify(candidate) === slug);
    if (value) asked.set(option.title, value);
  }

  let candidates = product.variants;
  for (const [title, value] of asked) {
    const narrowed = candidates.filter((variant) => variant.options[title] === value);
    if (narrowed.length > 0) candidates = narrowed;
  }
  const variant = best(candidates);
  const hasColourOption = product.options.some((option) => option.title === COLOUR);
  return {
    variant,
    options: variant?.options ?? {},
    colourParam: hasColourOption ? null : (first(params.colour) ?? null),
  };
}

export interface OptionChoice {
  value: string;
  params: Record<string, string>;
  current: boolean;
  // False when no variant has this value alongside the other options chosen.
  available: boolean;
  // A small picture of it, such as a colour, when one has been added.
  swatch: string | null;
  // When the chosen colour doesn't come in this value: the colour that does, which choosing it
  // moves to.
  colour: string | null;
}

export interface OptionGroup {
  title: string;
  current: string | null;
  choices: OptionChoice[];
}

const madeIn = (product: Product, colour: string | undefined, title: string, value: string) =>
  !colour ||
  title === COLOUR ||
  product.variants.some(
    (variant) => variant.options[COLOUR] === colour && variant.options[title] === value,
  );

// With a colour chosen, a size or finish that colour doesn't come in still shows, so shoppers see
// the whole range; choosing it moves to the best colour that does.
const colourWith = (product: Product, title: string, value: string) =>
  best(product.variants.filter((variant) => variant.options[title] === value))?.options[COLOUR] ??
  null;

// Whether a colour comes in everything else chosen, such as the size.
export const colourComesIn = (product: Product, colour: string, chosen: Record<string, string>) =>
  product.variants.some(
    (variant) =>
      variant.options[COLOUR] === colour &&
      Object.entries(chosen).every(
        ([title, value]) => title === COLOUR || variant.options[title] === value,
      ),
  );

export function optionGroups(product: Product, selection: Selection): OptionGroup[] {
  const colour = selection.options[COLOUR];
  return product.options.map((option) => ({
    title: option.title,
    current: selection.options[option.title] ?? null,
    choices: option.values.map((value) => {
      const moveTo = madeIn(product, colour, option.title, value)
        ? null
        : colourWith(product, option.title, value);
      const wanted = {
        ...selection.options,
        [option.title]: value,
        ...(moveTo && { [COLOUR]: moveTo }),
      };
      const params = Object.fromEntries(
        Object.entries(wanted).map(([title, chosen]) => [optionParam(title), slugify(chosen)]),
      );
      if (selection.colourParam) params.colour = selection.colourParam;
      return {
        value,
        params,
        swatch: option.swatches?.[value] ?? null,
        colour: moveTo,
        current: selection.options[option.title] === value,
        available: product.variants.some(
          (variant) =>
            isAvailable(variant) &&
            Object.entries(wanted).every(([title, chosen]) => variant.options[title] === chosen),
        ),
      };
    }),
  }));
}
