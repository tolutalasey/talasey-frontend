import { describe, expect, it } from 'vitest';
import { productFromForm, swatchOptions } from './product-form';
import type { AdminProduct } from './types';

const product = {
  id: 'p1',
  title: 'Jointing compound',
  options: [
    { title: 'Colour', values: ['Grey', 'Buff'], swatches: { Grey: '/media/a/grey.webp' } },
  ],
  variants: [
    { id: 'v1', title: 'Grey', options: { Colour: 'Grey' }, stockQuantity: 0 },
    { id: 'v2', title: 'Buff', options: { Colour: 'Buff' }, stockQuantity: 0 },
  ],
  images: [],
  stockMode: 'made_to_order',
  offlineAction: 'stockist',
} as unknown as AdminProduct;

function formWith(extra: Record<string, string>) {
  const form = new FormData();
  form.set('optionNames', 'Colour');
  form.set('variant.0.option.Colour', 'Grey');
  form.set('variant.1.option.Colour', 'Buff');
  form.set('swatch.0.0.value', 'Grey');
  form.set('swatch.0.1.value', 'Buff');
  for (const [name, value] of Object.entries(extra)) form.set(name, value);
  return form;
}

const swatchesOf = (form: FormData) => productFromForm(product, form, null).input.options[0];

describe('colour swatches', () => {
  it('offers them for colours and finishes only', () => {
    const options = [
      { title: 'Size', values: ['Small'] },
      { title: 'Colour', values: ['Grey'] },
      { title: 'Finish', values: ['Matt'] },
    ];
    expect(swatchOptions(options).map(({ option }) => option.title)).toEqual(['Colour', 'Finish']);
  });

  it('keeps a saved swatch and adds a new one', () => {
    const option = swatchesOf(
      formWith({
        'swatch.0.0.current': '/media/a/grey.webp',
        'swatch.0.1.file': JSON.stringify({ url: '/media/b/buff.webp', width: 40, height: 40 }),
      }),
    );
    expect(option?.swatches).toEqual({ Grey: '/media/a/grey.webp', Buff: '/media/b/buff.webp' });
  });

  it('replaces and removes swatches', () => {
    const replaced = swatchesOf(
      formWith({
        'swatch.0.0.current': '/media/a/grey.webp',
        'swatch.0.0.file': JSON.stringify({ url: '/media/c/new-grey.webp' }),
      }),
    );
    expect(replaced?.swatches).toEqual({ Grey: '/media/c/new-grey.webp' });

    const removed = swatchesOf(
      formWith({ 'swatch.0.0.current': '/media/a/grey.webp', 'swatch.0.0.remove': 'on' }),
    );
    expect(removed).toEqual({ title: 'Colour', values: ['Grey', 'Buff'] });
  });
});
