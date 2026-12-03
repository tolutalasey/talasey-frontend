import type { ReactNode } from 'react';
import { fallbackRanges } from '@/features/catalogue';
import { ImageIcon, LayersIcon, ProductsIcon } from '@/features/staff';
import { typeMeta } from './type-meta';
import type { ContentTypeInfo } from './types';

export type PageLevel = 'category' | 'range';

export interface ContentMenuItem {
  href: string;
  label: string;
  icon: ReactNode;
  text: string;
}

export interface ContentMenuGroup {
  label: string;
  items: ContentMenuItem[];
}

interface Entry {
  type?: string;
  label?: string;
  href?: string;
  text?: string;
  icon?: ReactNode;
}

const LEVEL_PAGES: Record<PageLevel, Entry> = {
  category: {
    type: 'range-page',
    label: 'Category pages',
    href: '/content/category-pages/',
    text: 'Top-level pages like Paving, Decking and Fencing.',
  },
  range: {
    type: 'range-page',
    label: 'Range pages',
    href: '/content/range-pages/',
    text: 'Pages inside a category, like Porcelain paving and Stone walling.',
  },
};

// The admin is organised by the kind of page, so it still makes sense if the site's design or
// menu changes. Brand and project pages are left out: they are not used at launch.
const MENU: { label: string; entries: Entry[] }[] = [
  {
    label: 'Pages',
    entries: [
      { type: 'home', label: 'Homepage' },
      LEVEL_PAGES.category,
      LEVEL_PAGES.range,
      {
        type: 'page',
        label: 'Standard pages',
        text: 'Text pages such as About, the landscaper scheme, know before you buy and the policies.',
      },
      { type: 'pergola-builder' },
      { type: 'fence-builder' },
    ],
  },
  {
    label: 'Products',
    entries: [
      {
        label: 'All products',
        href: '/admin/products/',
        text: 'Every product, by category: photos, text, options, prices and selling.',
        icon: <ProductsIcon />,
      },
    ],
  },
  {
    label: 'Knowledge Hub',
    entries: [
      { type: 'guide' },
      { type: 'faq' },
      { type: 'hub-document' },
      { type: 'video' },
      { type: 'brochure' },
      { type: 'acknowledgement' },
      { type: 'news-post' },
      { type: 'product-finder' },
    ],
  },
  {
    label: 'Gallery',
    entries: [{ type: 'inspiration', label: 'Gallery photos', icon: <ImageIcon /> }],
  },
  {
    label: 'Site',
    entries: [
      {
        label: 'Media library',
        href: '/admin/media/',
        text: 'Every photo and PDF. Replace one and it changes on every page that uses it.',
        icon: <ImageIcon />,
      },
      { type: 'navigation' },
      { type: 'site-settings' },
      { type: 'redirect' },
      { type: 'enquiry-inbox', icon: <LayersIcon /> },
    ],
  },
  { label: 'Wording', entries: [{ type: 'email' }, { type: 'legal' }, { type: 'finance' }] },
];

export function contentMenu(types: ContentTypeInfo[]): ContentMenuGroup[] {
  const byType = new Map(types.map((type) => [type.type, type]));
  return MENU.map(({ label, entries }) => ({
    label,
    items: entries.flatMap((entry) => {
      const type = entry.type ? byType.get(entry.type) : undefined;
      if (entry.type && !type) return [];
      const meta = typeMeta(entry.type ?? '');
      return [
        {
          href: entry.href ?? `/content/${entry.type}/`,
          label: entry.label ?? type?.label ?? '',
          icon: entry.icon ?? meta.icon,
          text: entry.text ?? meta.text,
        },
      ];
    }),
  })).filter((group) => group.items.length > 0);
}

export const levelPage = (level: PageLevel): Entry => LEVEL_PAGES[level];

const CODE_LEVELS = new Map(fallbackRanges.map((range) => [range.slug, range.kind]));

// Which list a range or category page sits in. The site's own pages keep the level set in code,
// so a page saved earlier with an older setting still lands where shoppers find it.
export const pageLevel = (key: string, savedKind: string | null): PageLevel =>
  CODE_LEVELS.get(key) ?? (savedKind === 'category' ? 'category' : 'range');
