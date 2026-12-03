'use server';

import { problemOf, savedText, storeProduct } from '@/features/admin';
import { dataFromForm, liveEntries, type Field } from '@/features/content-editor';
import { done, failed, staffApi, text } from '@/features/staff';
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

export async function saveProductPage(form: FormData) {
  const { page, input } = await storeProduct(form);
  const api = await staffApi();
  const problem = await saveWords(api, form, input.handle);
  if (problem) failed(page, problem);
  done(page, `${savedText(input)}${await saveFeatured(api, form, input.handle)}`);
}
