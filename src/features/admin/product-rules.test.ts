import { describe, expect, it } from 'vitest';
import { productRules } from './product-rules';

const formOf = (fields: Record<string, string>) => {
  const form = new FormData();
  for (const [name, value] of Object.entries(fields)) form.set(name, value);
  return form;
};

describe('productRules', () => {
  it('accepts a tidy product', () => {
    expect(
      productRules(
        formOf({ handle: 'spot-cleaner', 'variant.0.title': '1 L', 'variant.0.price': '12.99' }),
      ),
    ).toEqual({});
  });

  it('puts each problem on its own field', () => {
    expect(
      productRules(
        formOf({
          handle: 'Spot Cleaner',
          'variant.0.title': '1 L',
          'variant.0.price': '12.99',
          'variant.0.wasPrice': '10',
          'newVariant.0.title': '5 L',
          'newVariant.0.price': 'abc',
        }),
      ),
    ).toEqual({
      handle: expect.stringContaining('web address'),
      'variant.0.wasPrice': 'The was price of 1 L must be higher than its price',
      'newVariant.0.price': 'Enter the price of 5 L in pounds, like 89.99',
    });
  });

  it('skips blank new rows and rows marked for removal', () => {
    expect(
      productRules(
        formOf({
          'newVariant.1.title': '',
          'variant.2.title': 'Old',
          'variant.2.price': 'abc',
          'variant.2.remove': 'on',
        }),
      ),
    ).toEqual({});
  });
});
