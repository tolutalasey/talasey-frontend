interface Node {
  id: string;
  parentId: string | null;
}

// The category and every category under it, at any depth.
export function categoryAndBelow(categories: Node[], id: string): Set<string> {
  const found = new Set([id]);
  for (let grew = true; grew;) {
    grew = false;
    for (const category of categories) {
      if (category.parentId && found.has(category.parentId) && !found.has(category.id)) {
        found.add(category.id);
        grew = true;
      }
    }
  }
  return found;
}

// Categories in tree order, each with how deep it sits, so a list can indent them.
export function categoryTree<T extends Node>(categories: T[]): { category: T; depth: number }[] {
  const known = new Set(categories.map((category) => category.id));
  const under = (parentId: string | null, depth: number): { category: T; depth: number }[] =>
    categories
      .filter((category) =>
        parentId
          ? category.parentId === parentId
          : !category.parentId || !known.has(category.parentId),
      )
      .flatMap((category) => [{ category, depth }, ...under(category.id, depth + 1)]);
  return under(null, 0);
}
