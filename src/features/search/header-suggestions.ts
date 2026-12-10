// What the header search shows as someone types: finished searches, the categories the matches
// sit in, guides and help, and the top products, with the full count for "See all".
export interface HeaderSuggestions {
  searches: string[];
  categories: HeaderLink[];
  help: HeaderLink[];
  products: HeaderProduct[];
  total: number;
  // No product matched every word typed, so these are the closest matches.
  closest: boolean;
}

export interface HeaderLink {
  label: string;
  href: string;
}

export interface HeaderProduct {
  href: string;
  name: string;
  image: string | null;
  detail: string | null;
  price: string | null;
  stock: string | null;
}

export const NO_SUGGESTIONS: HeaderSuggestions = {
  searches: [],
  categories: [],
  help: [],
  products: [],
  total: 0,
  closest: false,
};

const tokens = (text: string) =>
  text
    .toLowerCase()
    .split(/\s+/)
    .map((word) => word.replace(/[^a-z0-9×-]/g, ''))
    .filter(Boolean);

// What was typed, as the finished searches begin with it.
export const typedStart = (query: string) => tokens(query).join(' ');

// Finishes what was typed from the names of the products found: "grey porc" becomes "grey
// porcelain paving" when a match is called Silver Grey Porcelain Paving. Each starts with exactly
// what was typed, so the rest can be shown in bold.
export function completions(query: string, titles: string[], limit = 4): string[] {
  const typed = tokens(query);
  const last = typed.at(-1);
  if (!last || last.length < 2) return [];
  const start = typedStart(query);
  const found = new Set<string>();
  for (const title of titles) {
    const words = tokens(title);
    const at = words.findIndex((word) => word.startsWith(last));
    if (at < 0) continue;
    const phrase = [...typed.slice(0, -1), ...words.slice(at, at + 3)].join(' ');
    if (phrase !== start && phrase.startsWith(start)) found.add(phrase);
    if (found.size === limit) break;
  }
  return [...found];
}
