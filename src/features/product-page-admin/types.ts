import type { Data, Field } from '@/features/content-editor';

// Field names of the page words in the product form, like extras.features.
export const WORDS_PREFIX = 'extras';

export interface PickableProduct {
  handle: string;
  title: string;
  // Why it wouldn't show on the product page yet, if it wouldn't.
  gap: 'hidden' | 'unpriced' | null;
}

export interface LinkedVideo {
  title: string;
  href: string;
}

// Everything on a product's page that lives outside the product itself.
export interface ProductPageExtras {
  fields: Field[];
  // The saved "Product extras" entry, if there is one yet.
  extrasId: string | null;
  // What the page shows now: the saved words, or those copied from the current site.
  words: Data;
  needsSaving: boolean;
  featured: boolean;
  products: PickableProduct[];
  videos: LinkedVideo[];
}
