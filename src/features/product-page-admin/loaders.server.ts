import 'server-only';
import type { AdminProduct } from '@/features/admin';
import type { ContentTypeInfo, Data, Field } from '@/features/content-editor';
import { builtInProductWords, withBuiltInWords } from '@/features/product';
import { staffApi } from '@/features/staff';
import type { LinkedVideo, PickableProduct, ProductPageExtras } from './types';

export const EXTRAS = 'product-extras';
export const HOME = 'home';

type Api = Awaited<ReturnType<typeof staffApi>>;

const listOf = async (api: Api, type: string) =>
  (await api.GET('/content/documents', { params: { query: { type } } })).data ?? [];

export async function savedDocument(api: Api, type: string, key: string) {
  const summary = (await listOf(api, type)).find((entry) => entry.key === key);
  if (!summary) return null;
  const { data } = await api.GET('/content/documents/{id}', {
    params: { path: { id: summary.id } },
  });
  return data ?? null;
}

const handlesOf = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];

async function featuredHandles(api: Api): Promise<string[]> {
  const home = await savedDocument(api, HOME, HOME);
  return handlesOf(home?.draft.products);
}

async function videosFor(api: Api, handle: string): Promise<LinkedVideo[]> {
  const summaries = await listOf(api, 'video');
  const documents = await Promise.all(
    summaries.map((summary) =>
      api.GET('/content/documents/{id}', { params: { path: { id: summary.id } } }),
    ),
  );
  return documents.flatMap(({ data }) =>
    data && handlesOf(data.draft.products).includes(handle)
      ? [{ title: data.title, href: `/content/edit/${data.id}/` }]
      : [],
  );
}

export async function getProductPageExtras(product: AdminProduct): Promise<ProductPageExtras> {
  const api = await staffApi();
  const [{ data: types = [] }, saved, featured, videos, { data: products = [] }] =
    await Promise.all([
      api.GET('/content/types'),
      savedDocument(api, EXTRAS, product.handle),
      featuredHandles(api),
      videosFor(api, product.handle),
      api.GET('/admin/products'),
    ]);
  const fields = ((types as ContentTypeInfo[]).find((type) => type.type === EXTRAS)?.fields ??
    []) as Field[];
  const builtIn = builtInProductWords(product.handle, product.options);
  const words: Data = withBuiltInWords<Data>(saved?.draft, builtIn);
  return {
    fields,
    extrasId: saved?.id ?? null,
    words: { ...words, description: words.description || product.description },
    needsSaving: Boolean(saved ?? builtIn),
    featured: featured.includes(product.handle),
    products: products
      .filter((other) => other.id !== product.id)
      .map(({ handle, title, published, priceFromPence }): PickableProduct => ({
        handle,
        title,
        gap: !published ? 'hidden' : priceFromPence === null ? 'unpriced' : null,
      }))
      .sort((a, b) => a.title.localeCompare(b.title)),
    videos,
  };
}
