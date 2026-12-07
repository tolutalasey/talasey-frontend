import { PRODUCT_HANDLE, STOCKED_HANDLE } from '../fixtures/stack.ts';

export const PRODUCT_PATH = `/products/${PRODUCT_HANDLE}/`;

// The smoke tests run these against staging and production too, so each must be a page the real
// catalogue and CMS have as well as the demo data.
export const indexablePages = [
  { name: 'home', path: '/' },
  { name: 'product', path: `/products/${STOCKED_HANDLE}/` },
  { name: 'range', path: '/fire-pits/' },
  { name: 'category', path: '/garden-screens/' },
  { name: 'curated filter page', path: '/garden-screens/powder-coated/' },
  { name: 'guides hub', path: '/guides/' },
  { name: 'guide', path: '/guides/choosing-a-garden-screen/' },
  { name: 'inspiration', path: '/inspiration/' },
  { name: 'help centre', path: '/help/' },
  { name: 'help topic', path: '/help/returns/' },
  { name: 'contact', path: '/contact/' },
  { name: 'samples', path: '/samples/' },
] as const;
