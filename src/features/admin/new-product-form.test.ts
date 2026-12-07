import { describe, expect, it } from 'vitest';
import { newProductFromForm, newProductProblems } from './product-form';
import type { AdminProduct } from './types';

const created = {
  id: 'p1',
  handle: 'orta-planter',
  title: 'Orta Planter',
  published: false,
  pageType: '1A',
  sellOnline: true,
  categoryId: null,
  description: null,
  variants: [{ id: 'v1', title: 'Orta Planter', sku: null, pricePence: null, weightKg: null }],
  images: [],
} as unknown as AdminProduct;

const formOf = (fields: Record<string, string>) => {
  const form = new FormData();
  for (const [name, value] of Object.entries(fields)) form.set(name, value);
  return form;
};

describe('newProductFromForm', () => {
  it('fills the new product from the New product form, keeping it hidden', () => {
    const { input } = newProductFromForm(
      created,
      formOf({
        title: 'Orta Planter',
        categoryId: 'c1',
        description: 'Rounded steel planter',
        pageType: '2',
        sku: 'ORTA-1',
        price: '349.99',
        weight: '45',
        newPhotos: JSON.stringify([{ url: '/media/a/orta.webp', width: 1600, height: 1200 }]),
      }),
    );
    expect(input).toMatchObject({
      published: false,
      categoryId: 'c1',
      description: 'Rounded steel planter',
      pageType: '2',
      sellOnline: false,
      variants: [{ id: 'v1', sku: 'ORTA-1', pricePence: 34999, weightKg: 45 }],
      images: [{ url: '/media/a/orta.webp', alt: 'Orta Planter', shows: null }],
    });
  });

  it('leaves the price empty when none is given, and ignores an unknown page type', () => {
    const { input } = newProductFromForm(
      created,
      formOf({ title: 'Orta Planter', pageType: '9', sellOnline: 'on' }),
    );
    expect(input.variants[0]?.pricePence).toBeNull();
    expect(input.pageType).toBeNull();
    expect(input.sellOnline).toBe(true);
  });

  it('says what to fix before anything is created', () => {
    expect(newProductProblems(formOf({ price: 'about 300', weight: 'heavy' }))).toEqual([
      'Enter the price in pounds, like 89.99, or leave it empty',
      'Enter the weight in kilograms, like 22.5, or leave it empty',
    ]);
    expect(newProductProblems(formOf({ price: '300' }))).toEqual([]);
  });
});
