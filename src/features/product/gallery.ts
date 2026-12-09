import type { ProductVariant } from '@/api-client';
import { currentSiteColourPhoto } from '@/lib/current-site/photos';
import type { ProductPhoto } from './content';

export interface PhotoChoice {
  size?: string;
  finish?: string;
  colour?: string;
  // Every option chosen, by name, such as { Colour: 'Kandla Grey', Size: '600 × 900' }.
  options?: Record<string, string>;
}

const KEYS = ['size', 'finish', 'colour'] as const;

// A photo of one option value shows once that value is chosen, or while nothing is chosen for that
// option yet, such as a planter's colours before the shopper picks one.
const showsChosen = (photo: ProductPhoto, chosen: PhotoChoice) => {
  if (!photo.shows) return true;
  const value = chosen.options?.[photo.shows.option];
  return value === undefined || value === photo.shows.value;
};

const matches = (photo: ProductPhoto, chosen: PhotoChoice) =>
  KEYS.every((key) => !photo[key] || photo[key] === chosen[key]) && showsChosen(photo, chosen);

// A photo of the option value chosen ranks above general photos; one of a value not chosen yet
// ranks below them.
const specificity = (photo: ProductPhoto, chosen: PhotoChoice) => {
  const fromShows = !photo.shows ? 0 : chosen.options?.[photo.shows.option] ? 1 : -1;
  return KEYS.filter((key) => photo[key]).length + fromShows;
};

// Photos for the size, finish and colour chosen: the closest matches first, then the photos that
// suit every option. The option's own photo, if there is one, leads.
export function photosFor(
  photos: ProductPhoto[],
  chosen: PhotoChoice,
  variant: Pick<ProductVariant, 'title'> & { thumbnail?: string | null },
  name: string,
): ProductPhoto[] {
  const ranked = photos
    .filter((photo) => matches(photo, chosen))
    .sort((a, b) => specificity(b, chosen) - specificity(a, chosen));
  const lead: ProductPhoto[] = variant.thumbnail
    ? [{ src: variant.thumbnail, alt: `${name}, ${variant.title}`, width: 800, height: 600 }]
    : [];
  return [...lead, ...ranked];
}

// A photo of one colour, for its swatch: the content team's photos tagged with that colour, or
// else that colour's photo on the current site.
export function colourPhoto(photos: ProductPhoto[], handle: string, colour: string): string | null {
  const wanted = colour.toLowerCase();
  const shown = (photo: ProductPhoto) =>
    photo.colour ?? (photo.shows?.option === 'Colour' ? photo.shows.value : null);
  return (
    photos.find((photo) => shown(photo)?.toLowerCase() === wanted)?.src ??
    currentSiteColourPhoto(handle, colour)
  );
}
