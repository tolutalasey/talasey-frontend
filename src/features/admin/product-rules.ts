import type { FieldProblems } from '@/features/staff/client';

const HANDLE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ROW = /^((?:variant|newVariant)\.\d+)\.title$/;

const textOf = (form: FormData, name: string) => {
  const value = form.get(name);
  return typeof value === 'string' ? value.trim() : '';
};

const poundsOf = (value: string) => {
  if (!value) return null;
  const pounds = Number(value.replace(/[£,\s]/g, ''));
  return Number.isFinite(pounds) ? pounds : Number.NaN;
};

const numberOf = (value: string) => (value ? Number(value.replace(/,/g, '')) : null);

// The product editor's rules that can be checked before anything is sent. The server checks
// them again, with the ones that need the database.
export function productRules(form: FormData): FieldProblems {
  const problems: FieldProblems = {};
  const handle = textOf(form, 'handle');
  if (handle && !HANDLE.test(handle)) {
    problems.handle = 'Use only lower-case letters, numbers and single hyphens in the web address';
  }
  for (const key of form.keys()) {
    const prefix = ROW.exec(key)?.[1];
    if (!prefix || form.get(`${prefix}.remove`) === 'on') continue;
    const field = (name: string) => `${prefix}.${name}`;
    const row = ['title', 'sku', 'price'].some((name) => textOf(form, field(name)));
    if (!row && prefix.startsWith('newVariant')) continue;
    const title = textOf(form, field('title')) || 'the new option';
    const price = poundsOf(textOf(form, field('price')));
    const was = poundsOf(textOf(form, field('wasPrice')));
    if (Number.isNaN(price) || (price !== null && price < 0)) {
      problems[field('price')] = `Enter the price of ${title} in pounds, like 89.99`;
    }
    if (Number.isNaN(was)) {
      problems[field('wasPrice')] = `Enter the was price of ${title} in pounds, or leave it empty`;
    } else if (was !== null && (price === null || Number.isNaN(price) || was <= price)) {
      problems[field('wasPrice')] = `The was price of ${title} must be higher than its price`;
    }
    const stock = numberOf(textOf(form, field('stock')));
    if (stock !== null && !Number.isInteger(stock)) {
      problems[field('stock')] = `Enter the stock of ${title} as a whole number`;
    }
    for (const [name, label] of [
      ['weight', 'weight'],
      ['coverage', 'coverage'],
    ] as const) {
      const value = numberOf(textOf(form, field(name)));
      if (value !== null && Number.isNaN(value)) {
        problems[field(name)] = `Enter the ${label} of ${title} as a number`;
      }
    }
  }
  for (const name of ['leadTimeMinDays', 'leadTimeMaxDays']) {
    const days = numberOf(textOf(form, name));
    if (days !== null && (!Number.isInteger(days) || days < 0)) {
      problems[name] = 'Enter lead times in whole days';
    }
  }
  return problems;
}
