import 'server-only';
import { getRanges, productCard, rangePath } from '@/features/catalogue';
import {
  alternativesFor,
  colourFamily,
  completions,
  searchProducts,
  words,
  type HeaderLink,
  type HeaderProduct,
  type HeaderSuggestions,
  type SearchRecord,
} from '@/features/search';
import { listingHref } from '@/lib/listing-href';
import { slugify } from '@/lib/slug';
import type { Range } from '@/features/catalogue';
import { searchSite } from './loaders.server';

const PRODUCTS = 4;
const CATEGORIES = 2;
const HELP = 2;
const HELP_KINDS = new Set(['guide', 'faq', 'video']);

const inRange = (record: SearchRecord, range: Range) => {
  const { categories = [], titleIncludes = [], clearance } = range.scope;
  if (clearance || categories.length === 0) return false;
  const title = record.title.toLowerCase();
  return (
    categories.some((category) => record.categories.includes(category)) &&
    (titleIncludes.length === 0 || titleIncludes.some((part) => title.includes(part.toLowerCase())))
  );
};

// The words typed that the category's own name doesn't cover, such as "grey" in "grey porc"
// for Porcelain Paving.
function extraWords(query: string, name: string) {
  const named = words(name);
  return words(query).filter(
    (word) =>
      !alternativesFor(word).some((option) => named.some((each) => each.startsWith(option))),
  );
}

// Where the matches sit, most matches first. When the only other word typed is a colour, the
// link opens the category already filtered to it: "Grey in Porcelain Paving".
function categoryLinks(query: string, hits: SearchRecord[], ranges: Range[]): HeaderLink[] {
  return ranges
    .map((range) => ({ range, count: hits.filter((hit) => inRange(hit, range)).length }))
    .filter(({ count }) => count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, CATEGORIES)
    .map(({ range }) => {
      const families = [...new Set(extraWords(query, range.name).map(colourFamily))];
      const family = families.length === 1 ? families[0] : null;
      return family
        ? {
            label: `${family} in ${range.name}`,
            href: listingHref(rangePath(range), { filters: { colour: [slugify(family)] } }),
          }
        : { label: range.name, href: rangePath(range) };
    });
}

function productLine(record: SearchRecord): HeaderProduct {
  const card = productCard(record);
  const sizes = record.options.Size ?? [];
  const detail =
    record.colours.length > 1
      ? `${record.colours.length} colours`
      : sizes.length > 1
        ? `${sizes.length} sizes`
        : (sizes[0] ?? null);
  return {
    href: card.href,
    name: record.title,
    image: record.thumbnail,
    detail,
    price: card.price && `${card.price} ${card.priceNote ?? ''}`.trim(),
    stock: card.stock?.level === 'in-stock' ? card.stock.label : null,
  };
}

export async function headerSuggestions(query: string): Promise<HeaderSuggestions> {
  const [result, content, ranges] = await Promise.all([
    searchProducts({ query, pageSize: 24 }),
    searchSite(query),
    getRanges(),
  ]);
  return {
    searches: result.partialMatch
      ? []
      : completions(
          query,
          result.hits.map((hit) => hit.title),
        ),
    categories: categoryLinks(query, result.hits, ranges),
    help: content
      .filter((group) => HELP_KINDS.has(group.kind))
      .flatMap((group) => group.entries)
      .slice(0, HELP)
      .map((entry) => ({ label: entry.title, href: entry.href })),
    products: result.hits.slice(0, PRODUCTS).map(productLine),
    total: result.total,
    closest: result.partialMatch,
  };
}
