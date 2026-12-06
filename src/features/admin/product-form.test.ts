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

describe('pack details', () => {
  const variantsOf = (extra: Record<string, string>) =>
    productFromForm(product, formWith(extra), null).input.variants;

  it('reads pieces per pack, thickness and what comes in each pack', () => {
    const [grey, buff] = variantsOf({
      'variant.0.piecesPerPack': '24',
      'variant.0.thickness': '20',
      'variant.0.packContents': '4 x centre stones\n12 x ring stones',
      'variant.1.packContents': '',
    });
    expect(grey).toMatchObject({
      piecesPerPack: 24,
      thicknessMm: 20,
      packContents: '4 x centre stones\n12 x ring stones',
    });
    expect(buff).toMatchObject({ piecesPerPack: null, thicknessMm: null, packContents: null });
  });

  it('says what to fix when a number is not a number', () => {
    const { problems } = productFromForm(
      product,
      formWith({ 'variant.0.piecesPerPack': 'lots', 'variant.0.thickness': 'thick' }),
      null,
    );
    expect(problems).toEqual(
      expect.arrayContaining([
        'Enter the pieces per pack of Grey as a whole number',
        'Enter the thickness of Grey in millimetres, like 20',
      ]),
    );
  });
});
