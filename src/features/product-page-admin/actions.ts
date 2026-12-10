'use server';

import { problemOf, savedText, storeProduct } from '@/features/admin';
import { dataFromForm, liveEntries, type Field } from '@/features/content-editor';
import { redirect } from 'next/navigation';
import {
  failed,
  type FormResult,
  refused,
  saved,
  staffAction,
  staffApi,
  staffStep,
  text,
} from '@/features/staff';
import { builtInProductWords, withBuiltInWords } from '@/features/product';
import { EXTRAS, HOME, savedDocument } from './loaders.server';
import { WORDS_PREFIX } from './types';

type Api = Awaited<ReturnType<typeof staffApi>>;

const extrasFields = async (api: Api): Promise<Field[]> => {
  const { data = [] } = await api.GET('/content/types');
  return (data.find((type) => type.type === EXTRAS)?.fields ?? []) as Field[];
};

const hasWords = (data: Record<string, unknown>) =>
  Object.entries(data).some(
    ([name, value]) => !['product', 'description'].includes(name) && value !== false,
  );

// Saves the draft and puts it live, or creates it live. Returns the problem if it can't.
async function saveLive(
  api: Api,
  id: string | null,
  type: string,
  data: Record<string, unknown>,
): Promise<string | null> {
  const saved = id
    ? await api.PUT('/content/documents/{id}', { params: { path: { id } }, body: { data } })
    : await api.POST('/content/documents', { body: { type, data } });
  if (!saved.data) return problemOf(saved.error);
  const { error } = await api.POST('/content/documents/{id}/publish', {
    params: { path: { id: saved.data.id } },
  });
  return error ? problemOf(error) : null;
}

async function saveWords(api: Api, form: FormData, handle: string): Promise<string | null> {
  const id = text(form, 'extrasId') ?? null;
  const data = {
    ...dataFromForm(await extrasFields(api), form, {}, WORDS_PREFIX),
    product: handle,
    description: text(form, 'description'),
  };
  if (!id && form.get('extrasNeeded') !== 'on' && !hasWords(data)) return null;
  const problem = await saveLive(api, id, EXTRAS, data);
  return problem && `The product is saved, but its page words are not live yet:\n${problem}`;
}

// Adds or takes the product off the homepage's featured products. Someone part-way through
// changing the homepage keeps their unpublished changes: the switch then waits with them.
async function saveFeatured(api: Api, form: FormData, handle: string): Promise<string> {
  const wanted = form.get('featured') === 'on';
  if (wanted === (form.get('featuredWas') === 'on')) return '';
  const home = await savedDocument(api, HOME, HOME);
  const draft = home?.draft ?? liveEntries(HOME)[0]?.data ?? {};
  const current = Array.isArray(draft.products) ? (draft.products as string[]) : [];
  const products = wanted
    ? [...current.filter((item) => item !== handle), handle]
    : current.filter((item) => item !== handle);
  const data = { ...draft, products };
  if (home && home.status !== 'published') {
    const { error } = await api.PUT('/content/documents/{id}', {
      params: { path: { id: home.id } },
      body: { data },
    });
    return error
      ? ' The homepage could not be changed.'
      : ' The homepage has other changes waiting, so the featured products change goes live when the homepage is published.';
  }
  const problem = await saveLive(api, home?.id ?? null, HOME, data);
  return problem
    ? ' The homepage could not be changed.'
    : wanted
      ? ' It is now in the featured products on the homepage.'
      : ' It is no longer featured on the homepage.';
}

export const saveProductPage = staffAction(
  'Save product page',
  async (_: FormResult | null, form: FormData): Promise<FormResult> => {
    const stored = await storeProduct(form);
    if (!stored.ok) return refused(stored.problems, stored.fields);
    const { page, input } = stored;
    const api = await staffApi();
    const problem = await saveWords(api, form, input.handle);
    if (problem) return refused(problem);
    return saved(`${savedText(input)}${await saveFeatured(api, form, input.handle)}`, [page]);
  },
);

const OLD_WORDS_PAGE = '/admin/catalogue/';
const TIME_BUDGET_MS = 40_000;
const BATCH = 5;

// Saves the words copied from the current site as each product's own page words, so they can be
// downloaded in the master sheet and edited there. Stops before the server's time limit; running
// it again carries on where it left off.
export const loadOldProductWords = staffStep('Load old product words', async (form: FormData) => {
  const after = text(form, 'after') ?? '';
  const started = Date.now();
  const api = await staffApi();
  const [{ data: products }, { data: saved }] = await Promise.all([
    api.GET('/admin/products'),
    api.GET('/content/documents', { params: { query: { type: EXTRAS } } }),
  ]);
  if (!products || !saved) failed(OLD_WORDS_PAGE, 'Could not read the products. Try again.');
  const withWords = new Set(saved.map((document) => document.key));
  const waiting = products
    .filter((product) => !withWords.has(product.handle) && product.handle > after)
    .sort((a, b) => a.handle.localeCompare(b.handle));

  let checked = 0;
  let last = after;
  let loaded = 0;
  const problems: string[] = [];
  for (let start = 0; start < waiting.length; start += BATCH) {
    if (Date.now() - started > TIME_BUDGET_MS) break;
    const outcomes = await Promise.all(
      waiting.slice(start, start + BATCH).map(async (summary) => {
        const { data: product } = await api.GET('/admin/products/{id}', {
          params: { path: { id: summary.id } },
        });
        const words = product && builtInProductWords(product.handle, product.options);
        if (!product || !words) return 'none' as const;
        const problem = await saveLive(api, null, EXTRAS, {
          ...words,
          description: words.description || product.description,
        });
        return problem ? `${product.title}: ${problem}` : ('loaded' as const);
      }),
    );
    checked += outcomes.length;
    last = waiting[checked - 1]?.handle ?? last;
    loaded += outcomes.filter((outcome) => outcome === 'loaded').length;
    problems.push(...outcomes.filter((outcome) => outcome !== 'loaded' && outcome !== 'none'));
  }
  const left = waiting.length - checked;
  const summary = [
    `${loaded} product pages now have the current site's words saved as their own.`,
    left > 0 && `${left} products still to check: click the button again to carry on.`,
    left === 0 && 'Every product has been checked.',
  ]
    .filter(Boolean)
    .join(' ');
  const next = left > 0 ? `&after=${encodeURIComponent(last)}` : '';
  const outcome =
    problems.length > 0
      ? `error=${encodeURIComponent(`${summary}\nNot loaded:\n${problems.join('\n')}`)}`
      : `message=${encodeURIComponent(summary)}`;
  redirect(`${OLD_WORDS_PAGE}?${outcome}${next}`);
});

// The copy's page words start as the original's, so its page reads the same until changed.
async function copyWords(
  api: Api,
  from: { handle: string; options: { title: string; values: string[] }[] },
  to: string,
) {
  const own = await savedDocument(api, EXTRAS, from.handle);
  const builtIn = builtInProductWords(from.handle, from.options);
  if (!own && !builtIn) return null;
  const words = withBuiltInWords<Record<string, unknown>>(own?.draft, builtIn);
  return saveLive(api, null, EXTRAS, { ...words, product: to });
}

export const duplicateProduct = staffAction(
  'Duplicate product',
  async (_: FormResult | null, form: FormData): Promise<FormResult> => {
    const api = await staffApi();
    const path = { params: { path: { id: text(form, 'id') ?? '' } } };
    const [{ data: original }, { data: copy, error }] = await Promise.all([
      api.GET('/admin/products/{id}', path),
      api.POST('/admin/products/{id}/duplicate', path),
    ]);
    if (!copy || !original) return refused(problemOf(error));
    const problem = await copyWords(api, original, copy.handle);
    const message = problem
      ? `Copy made, but its page words did not copy:\n${problem}`
      : 'Copy made. It stays hidden until you show it. Add its SKUs and barcodes first.';
    return saved(message, ['/admin/products/'], `/admin/products/${copy.id}/`);
  },
);
