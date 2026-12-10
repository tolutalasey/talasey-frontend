import { photoShowsList } from '@/api-client';
import { decimal, pence, range, text, whole } from '@/features/staff';
import type { AdminProduct, ProductInput } from './types';

type ProductPageType = ProductInput['pageType'];
type StockMode = ProductInput['stockMode'];
type OfflineAction = ProductInput['offlineAction'];

export interface UploadedPhoto {
  url: string;
  width: number;
  height: number;
}

// Blank rows under the options table, for adding options without leaving the page.
export const NEW_OPTION_ROWS = 3;

const SHOWS_SEPARATOR = '::';

// The choices for "this photo shows", one per option value, like Colour: Kandla Grey.
export const photoShowsChoices = (options: { title: string; values: string[] }[]) =>
  options.flatMap((option) =>
    option.values.map((value) => ({
      value: `${option.title}${SHOWS_SEPARATOR}${value}`,
      label: `${option.title}: ${value}`,
    })),
  );

type PhotoShows = { option: string; value: string }[];

// The boxes ticked for what a photo shows, one per option value.
export const photoShowsValues = (shows: unknown) =>
  photoShowsList(shows).map(({ option, value }) => `${option}${SHOWS_SEPARATOR}${value}`);

const photoShowsFrom = (form: FormData, name: string): PhotoShows =>
  form.getAll(name).flatMap((ticked) => {
    const [option, value] = String(ticked).split(SHOWS_SEPARATOR);
    return option && value ? [{ option, value }] : [];
  });

type SwatchedOption = { title: string; values: string[]; swatches?: Record<string, string> };

// Options a shopper picks by look, so a small picture helps: colours and finishes.
export const swatchOptions = <Option extends SwatchedOption>(options: Option[]) =>
  options.flatMap((option, index) =>
    /colou?r|finish/i.test(option.title) ? [{ option, index }] : [],
  );

// A photo the browser already sent to the API, as the form holds it.
// Photos the browser already sent to the API, from the several-photos picker.
const sentPhotos = (value: FormDataEntryValue | null): UploadedPhoto[] => {
  if (typeof value !== 'string' || !value.startsWith('[')) return [];
  try {
    return (JSON.parse(value) as Partial<UploadedPhoto>[]).flatMap((photo) =>
      typeof photo.url === 'string' && photo.url.startsWith('/media/')
        ? [{ url: photo.url, width: photo.width ?? 1200, height: photo.height ?? 900 }]
        : [],
    );
  } catch {
    return [];
  }
};

const sentPhotoUrl = (value: FormDataEntryValue | null) => {
  if (typeof value !== 'string' || !value) return null;
  try {
    const url = (JSON.parse(value) as { url?: unknown }).url;
    return typeof url === 'string' && url.startsWith('/media/') ? url : null;
  } catch {
    return null;
  }
};

// The swatches as the form leaves them: a new picture replaces the old, Remove takes it away.
// A page without swatch fields keeps what was saved.
function swatchesFrom(form: FormData, current: SwatchedOption[]) {
  const byTitle = new Map<string, Record<string, string>>();
  current.forEach((option, index) => {
    const swatches: Record<string, string> = {};
    option.values.forEach((_, valueIndex) => {
      const field = `swatch.${index}.${valueIndex}`;
      const value = text(form, `${field}.value`);
      if (!value) return;
      const picture =
        sentPhotoUrl(form.get(`${field}.file`)) ??
        (form.get(`${field}.remove`) === 'on' ? null : text(form, `${field}.current`));
      if (picture) swatches[value] = picture;
    });
    const hadFields = option.values.some((_, valueIndex) =>
      form.has(`swatch.${index}.${valueIndex}.value`),
    );
    byTitle.set(option.title, hadFields ? swatches : (option.swatches ?? {}));
  });
  return byTitle;
}

const withSwatches = (
  title: string,
  values: string[],
  kept: Map<string, Record<string, string>>,
) => {
  const swatches = Object.fromEntries(
    Object.entries(kept.get(title) ?? {}).filter(([value]) => values.includes(value)),
  );
  return Object.keys(swatches).length > 0 ? { title, values, swatches } : { title, values };
};

const optionNamesFrom = (form: FormData, current: AdminProduct) => {
  const typed = text(form, 'optionNames');
  if (typed === null) return form.has('optionNames') ? [] : current.options.map((o) => o.title);
  return [
    ...new Set(
      typed
        .split(',')
        .map((name) => name.trim())
        .filter(Boolean),
    ),
  ];
};

const valuesOf = (variants: { options: Record<string, string> }[], name: string) => [
  ...new Set(variants.flatMap((variant) => variant.options[name] ?? [])),
];

// The product as staff left the form: the fields on the page replace the saved ones; anything
// the form doesn't show (colour photos, made-to-measure sizes) is kept as it was.
export function productFromForm(
  current: AdminProduct,
  form: FormData,
  uploaded: UploadedPhoto | null,
): { input: ProductInput; problems: string[] } {
  const problems: string[] = [];
  const optionNames = optionNamesFrom(form, current);

  const readRow = (prefix: string, fallbackTitle: string) => {
    const field = (name: string) => `${prefix}.${name}`;
    const options = Object.fromEntries(
      optionNames.flatMap((name) => {
        const value = text(form, field(`option.${name}`));
        return value ? [[name, value]] : [];
      }),
    );
    const price = pence(form, field('price'));
    const wasPrice = pence(form, field('wasPrice'));
    const stock = whole(form, field('stock'));
    const weight = decimal(form, field('weight'));
    const coverage = decimal(form, field('coverage'));
    const pieces = whole(form, field('piecesPerPack'));
    const thickness = range(form, field('thickness'));
    const title =
      text(form, field('title')) ?? (Object.values(options).join(' / ') || fallbackTitle);
    if (Number.isNaN(price)) problems.push(`Enter the price of ${title} in pounds, like 89.99`);
    if (Number.isNaN(wasPrice)) {
      problems.push(`Enter the was price of ${title} in pounds, like 120.00, or leave it empty`);
    } else if (wasPrice !== null && (price === null || Number.isNaN(price) || wasPrice <= price)) {
      problems.push(`The was price of ${title} must be higher than its price`);
    }
    if (Number.isNaN(stock)) problems.push(`Enter the stock of ${title} as a whole number`);
    if (Number.isNaN(weight) || Number.isNaN(coverage)) {
      problems.push(`Enter the weight and coverage of ${title} as numbers`);
    }
    if (Number.isNaN(pieces))
      problems.push(`Enter the pieces per pack of ${title} as a whole number`);
    const thicknessOk =
      !thickness || (!Number.isNaN(thickness.min) && (thickness.max ?? Infinity) > thickness.min);
    if (!thicknessOk) {
      problems.push(
        `Enter the thickness of ${title} in millimetres, like 20, or 8-12 if it varies`,
      );
    }
    return {
      title,
      options,
      sku: text(form, field('sku')),
      pricePence: price,
      wasPricePence: Number.isNaN(wasPrice) ? null : wasPrice,
      stockQuantity: stock ?? 0,
      weightKg: weight,
      coverageM2: coverage,
      piecesPerPack: pieces === 0 || Number.isNaN(pieces) ? null : pieces,
      thicknessMm: thicknessOk ? (thickness?.min ?? null) : null,
      thicknessMaxMm: thicknessOk ? (thickness?.max ?? null) : null,
    };
  };

  const kept = current.variants.flatMap((variant, index) =>
    form.get(`variant.${index}.remove`) === 'on'
      ? []
      : [
          {
            ...variant,
            ...readRow(`variant.${index}`, variant.title),
            packContents: form.has(`variant.${index}.packContents`)
              ? text(form, `variant.${index}.packContents`)
              : variant.packContents,
          },
        ],
  );
  const added = Array.from({ length: NEW_OPTION_ROWS }, (_, index) => `newVariant.${index}`)
    .filter((prefix) =>
      ['title', 'sku', 'price', ...optionNames.map((name) => `option.${name}`)].some((name) =>
        text(form, `${prefix}.${name}`),
      ),
    )
    .map((prefix) => ({ barcode: null, packContents: null, ...readRow(prefix, current.title) }));
  const variants = [...kept, ...added];
  if (variants.length === 0) problems.push('Keep at least one option, so the product can be sold');

  // A photo left without a description is described by the product's name, so it never blocks a save.
  const photoAlt = text(form, 'title') ?? current.title;
  const placeOf = (index: number) => {
    const place = Number(text(form, `image.${index}.position`));
    return Number.isFinite(place) && text(form, `image.${index}.position`) !== null ? place : index;
  };
  const images = current.images
    .map((image, index) => ({
      image: {
        ...image,
        alt: text(form, `image.${index}.alt`) ?? photoAlt,
        shows: photoShowsFrom(form, `image.${index}.shows`),
      },
      place: placeOf(index),
      removed: form.get(`image.${index}.remove`) === 'on',
    }))
    .filter(({ removed }) => !removed)
    .sort((a, b) => a.place - b.place)
    .map(({ image }) => image);
  // Each new photo carries its own description and option, by its place in the list chosen.
  const newPhoto = (photo: UploadedPhoto, index: number) => ({
    url: photo.url,
    width: photo.width,
    height: photo.height,
    alt: text(form, `newPhoto.${index}.alt`) ?? photoAlt,
    shows: photoShowsFrom(form, `newPhoto.${index}.shows`),
  });
  if (uploaded) {
    images.push({
      url: uploaded.url,
      width: uploaded.width,
      height: uploaded.height,
      alt: photoAlt,
      shows: [],
    });
  }
  images.push(...sentPhotos(form.get('newPhotos')).map(newPhoto));

  const minDays = whole(form, 'leadTimeMinDays');
  const maxDays = whole(form, 'leadTimeMaxDays');
  if (Number.isNaN(minDays) || Number.isNaN(maxDays))
    problems.push('Enter lead times in whole days');

  const colourSetId = text(form, 'colourSetId');
  const {
    id: _id,
    attributes: _attributes,
    pimSku: _pim,
    updatedAt: _updated,
    problems: _checks,
    ...unchanged
  } = current;
  return {
    problems,
    input: {
      ...unchanged,
      options: optionNames.map((title) =>
        withSwatches(title, valuesOf(variants, title), swatchesFrom(form, current.options)),
      ),
      title: text(form, 'title') ?? '',
      handle: text(form, 'handle') ?? '',
      subtitle: text(form, 'subtitle'),
      brand: text(form, 'brand'),
      description: text(form, 'description'),
      published: form.get('published') === 'on',
      categoryId: text(form, 'categoryId'),
      pageType: (text(form, 'pageType') as ProductPageType | null) ?? null,
      stockMode: (text(form, 'stockMode') as StockMode | null) ?? current.stockMode,
      sellOnline: form.get('sellOnline') === 'on',
      position: whole(form, 'position') ?? 0,
      offlineAction: (text(form, 'offlineAction') as OfflineAction | null) ?? current.offlineAction,
      leadTimeMinDays: minDays,
      leadTimeMaxDays: maxDays,
      colourSetId,
      colourOption: colourSetId ? text(form, 'colourOption') : null,
      colourOptionValue: colourSetId ? text(form, 'colourOptionValue') : null,
      colourRequired: form.get('colourRequired') === 'on',
      variants,
      images,
    },
  };
}

const PAGE_TYPE_VALUES = new Set(['1A', '1B', '2', '3', '4']);

// What stops the New product form being saved, checked before anything is created.
export function newProductProblems(form: FormData): string[] {
  const problems: string[] = [];
  if (Number.isNaN(pence(form, 'price'))) {
    problems.push('Enter the price in pounds, like 89.99, or leave it empty');
  }
  if (Number.isNaN(decimal(form, 'weight'))) {
    problems.push('Enter the weight in kilograms, like 22.5, or leave it empty');
  }
  return problems;
}

// A product just created from its name, filled in from the New product form: the basics, its
// first option and any photos sent. Everything else keeps the new product's defaults.
export function newProductFromForm(
  created: AdminProduct,
  form: FormData,
): { input: ProductInput; problems: string[] } {
  const problems = newProductProblems(form);
  const price = pence(form, 'price');
  const weight = decimal(form, 'weight');
  const pageType = text(form, 'pageType');
  const title = text(form, 'title') ?? created.title;
  const [first, ...others] = created.variants;
  const variant = first && {
    ...first,
    title,
    sku: text(form, 'sku'),
    pricePence: Number.isNaN(price) ? null : price,
    weightKg: Number.isNaN(weight) ? null : weight,
  };
  const {
    id: _id,
    attributes: _attributes,
    pimSku: _pimSku,
    updatedAt: _updatedAt,
    problems: _checks,
    ...editable
  } = created;
  return {
    input: {
      ...editable,
      title,
      description: text(form, 'description'),
      categoryId: text(form, 'categoryId'),
      pageType: pageType && PAGE_TYPE_VALUES.has(pageType) ? (pageType as ProductPageType) : null,
      sellOnline: form.get('sellOnline') === 'on',
      variants: variant ? [variant, ...others] : others,
      images: [
        ...created.images,
        ...sentPhotos(form.get('newPhotos')).map((photo) => ({
          ...photo,
          alt: title,
          shows: [],
        })),
      ],
    },
    problems,
  };
}
