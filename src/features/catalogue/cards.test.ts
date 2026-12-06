import { describe, expect, it } from 'vitest';
import { toSearchRecord } from '@/features/search';
import { testProduct, testVariant } from '@/test/products';
import { productCard } from './cards';

const soldOut = testVariant({ stock: { managed: true, quantity: 0, backorder: false } });

describe('productCard stock wording', () => {
  it('says a product we only sell through stockists is available from a stockist', () => {
    const record = toSearchRecord(testProduct({ sellOnline: false, variants: [soldOut] }));
    expect(productCard(record).stock).toEqual({
      level: 'in-stock',
      label: 'Available from stockist',
    });
  });

  it('says out of stock only when it is sold online and none is left', () => {
    const record = toSearchRecord(testProduct({ sellOnline: true, variants: [soldOut] }));
    expect(productCard(record).stock).toEqual({ level: 'out-of-stock', label: 'Out of stock' });
  });
});
