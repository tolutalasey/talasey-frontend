import { describe, expect, it } from 'vitest';
import { categoryAndBelow, categoryTree } from './categories';

const category = (id: string, parentId: string | null) => ({
  id,
  parentId,
  name: id,
  handle: id,
});

const categories = [
  category('paving', 'landscaping'),
  category('landscaping', null),
  category('porcelain', 'paving'),
  category('screens', 'steelwork'),
  category('steelwork', null),
];

describe('categories', () => {
  it('takes in every category under the chosen one', () => {
    expect([...categoryAndBelow(categories, 'landscaping')].sort()).toEqual([
      'landscaping',
      'paving',
      'porcelain',
    ]);
  });

  it('lists categories in tree order with their depth', () => {
    expect(categoryTree(categories).map(({ category, depth }) => `${depth}${category.id}`)).toEqual(
      ['0landscaping', '1paving', '2porcelain', '0steelwork', '1screens'],
    );
  });
});
