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

  it('reads a thickness that varies, like 8-12', () => {
    const [grey, buff] = variantsOf({
      'variant.0.thickness': '8-12',
      'variant.1.thickness': '8 to 12',
    });
    expect(grey).toMatchObject({ thicknessMm: 8, thicknessMaxMm: 12 });
    expect(buff).toMatchObject({ thicknessMm: 8, thicknessMaxMm: 12 });
    const { problems } = productFromForm(
      product,
      formWith({ 'variant.0.thickness': '12-8' }),
      null,
    );
    expect(problems.some((problem) => problem.includes('8-12 if it varies'))).toBe(true);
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
        'Enter the thickness of Grey in millimetres, like 20, or 8-12 if it varies',
      ]),
    );
  });
});

describe('photos', () => {
  const withPhotos = {
    ...product,
    images: [
      { url: '/media/a/one.webp', alt: 'One', width: 10, height: 10, shows: null },
      { url: '/media/b/two.webp', alt: 'Two', width: 10, height: 10, shows: null },
      { url: '/media/c/three.webp', alt: 'Three', width: 10, height: 10, shows: null },
    ],
  } as unknown as AdminProduct;
  const urlsOf = (extra: Record<string, string>) =>
    productFromForm(withPhotos, formWith(extra), null).input.images.map((image) => image.url);

  it('saves photos in the order they were dragged into', () => {
    expect(
      urlsOf({ 'image.0.position': '2', 'image.1.position': '0', 'image.2.position': '1' }),
    ).toEqual(['/media/b/two.webp', '/media/c/three.webp', '/media/a/one.webp']);
  });

  it('adds several sent photos at once, after the rest, and ignores anything else', () => {
    expect(
      urlsOf({
        newPhotos: JSON.stringify([
          { url: '/media/d/four.webp', width: 800, height: 600 },
          { url: 'https://elsewhere.example/five.jpg' },
          { url: '/media/e/six.webp', width: 800, height: 600 },
        ]),
      }),
    ).toEqual([
      '/media/a/one.webp',
      '/media/b/two.webp',
      '/media/c/three.webp',
      '/media/d/four.webp',
      '/media/e/six.webp',
    ]);
  });
});
