import { z } from 'zod';

const photo = z.object({
  src: z.string().min(1),
  alt: z.string(),
  width: z.number().positive(),
  height: z.number().positive(),
  // Show this photo when these options are chosen; empty means it suits every option.
  size: z.string().nullish(),
  finish: z.string().nullish(),
  colour: z.string().nullish(),
  // Set in /admin: the options this photo shows, such as Colour: White and Colour: Grey. A single
  // option, as saved before a photo could show several, counts as a list of one.
  shows: z
    .preprocess(
      (value) => (value == null ? [] : Array.isArray(value) ? value : [value]),
      z.array(z.object({ option: z.string(), value: z.string() })),
    )
    .optional(),
});

export const productContentSchema = z.object({
  photos: z.array(photo).default([]),
  completeTheJob: z.array(z.object({ handle: z.string(), reason: z.string() })).default([]),
  documents: z.array(z.object({ title: z.string(), url: z.string() })).default([]),
  // Replaces the product's own description under its name.
  description: z.string().nullish(),
  features: z.array(z.string()).default([]),
  // The words on each colour's own page, for a product sold in several colours.
  colours: z
    .array(
      z.object({
        colour: z.string(),
        description: z.string().nullish(),
        features: z.array(z.string()).default([]),
      }),
    )
    .default([]),
  warranty: z.string().nullish(),
  installation: z.string().nullish(),
  care: z.string().nullish(),
  faqs: z.array(z.object({ question: z.string(), answer: z.string() })).default([]),
  soldAs: z.string().nullish(),
  suits: z.array(z.string()).default([]),
});

export type ProductContent = z.infer<typeof productContentSchema>;
export type ProductPhoto = ProductContent['photos'][number];

export const emptyProductContent: ProductContent = {
  photos: [],
  completeTheJob: [],
  documents: [],
  features: [],
  colours: [],
  faqs: [],
  suits: [],
};

// What the content team publishes for a product in /content ("Product extras").
export const productExtrasSchema = productContentSchema
  .omit({ photos: true })
  .extend({ product: z.string() });

export type ProductExtras = z.infer<typeof productExtrasSchema>;

const filled = (value: unknown) =>
  Array.isArray(value) ? value.length > 0 : value !== null && value !== undefined && value !== '';

function entryFor(handle: string, entries: unknown[]): ProductExtras | undefined {
  return entries
    .map((entry) => productExtrasSchema.safeParse(entry))
    .find((parsed) => parsed.success && parsed.data.product === handle)?.data;
}

type Words = Record<string, unknown>;
type ColourWords = ProductContent['colours'][number];

const coloursOf = (value: unknown): ColourWords[] =>
  Array.isArray(value)
    ? value.filter((entry): entry is ColourWords => typeof entry?.colour === 'string')
    : [];

const sameColour = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

// Each colour keeps its own words; a colour left blank uses the built-in words for that colour.
function mergeColours(own: ColourWords[], base: ColourWords[]): ColourWords[] {
  const fromBase = base.map((builtIn) => {
    const saved = own.find((entry) => sameColour(entry.colour, builtIn.colour));
    return {
      colour: builtIn.colour,
      description: saved?.description || builtIn.description || null,
      features: saved?.features?.length ? saved.features : (builtIn.features ?? []),
    };
  });
  const added = own.filter(
    (entry) => !base.some((builtIn) => sameColour(builtIn.colour, entry.colour)),
  );
  return [...fromBase, ...added];
}

// Saved words win, field by field, over the built-in words copied from the current site.
export function withBuiltInWords<T extends Words>(
  own: T | null | undefined,
  base: Words | null,
): T {
  const merged: Words = { ...base };
  for (const [key, value] of Object.entries(own ?? {})) {
    if (filled(value) || !filled(merged[key])) merged[key] = value;
  }
  if (base) merged.colours = mergeColours(coloursOf(own?.colours), coloursOf(base.colours));
  return merged as T;
}

// What is published in /content wins, field by field, over the built-in words copied from the
// current site.
export function extrasFor(
  handle: string,
  published: unknown[],
  builtIn: unknown[] = [],
): Omit<ProductContent, 'photos'> {
  const own = entryFor(handle, published);
  const base = entryFor(handle, builtIn);
  if (!own && !base) return emptyProductContent;
  const merged = withBuiltInWords({ ...emptyProductContent, ...own }, base ?? null);
  const { product: _product, ...content } = merged;
  return content as Omit<ProductContent, 'photos'>;
}
