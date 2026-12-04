import 'server-only';
import { revalidatePath } from 'next/cache';
import { staffApi, text } from '@/features/staff';
import { productFromForm } from './product-form';
import type { ProductInput } from './types';
import { uploadPhoto } from './upload.server';

export const problemOf = (error: unknown) => {
  const message = (error as { message?: unknown } | undefined)?.message;
  return Array.isArray(message)
    ? message.join('\n')
    : String(message ?? 'That did not work. Try again.');
};

export type Stored =
  | { ok: true; page: string; input: ProductInput }
  | { ok: false; problems: string[]; fields?: Record<string, string> };

// Saves the product part of the product page, or says what stopped it.
export async function storeProduct(form: FormData): Promise<Stored> {
  const productId = text(form, 'id') ?? '';
  const page = `/admin/products/${productId}/`;
  const api = await staffApi();
  const { data: current } = await api.GET('/admin/products/{id}', {
    params: { path: { id: productId } },
  });
  if (!current) return { ok: false, problems: ['That product no longer exists'] };

  const { input, problems } = productFromForm(current, form, null);
  if (problems.length > 0) return { ok: false, problems };
  const upload = await uploadPhoto(form, 'newPhoto');
  if (!upload.ok)
    return { ok: false, problems: [upload.problem], fields: { newPhoto: upload.problem } };
  const withPhoto = upload.photo ? productFromForm(current, form, upload.photo).input : input;

  const { error } = await api.PUT('/admin/products/{id}', {
    params: { path: { id: productId } },
    body: withPhoto,
  });
  if (error) return { ok: false, problems: problemOf(error).split('\n') };
  revalidatePath('/admin/products/');
  revalidatePath(page);
  return { ok: true, page, input: withPhoto };
}

export const savedText = (input: ProductInput) =>
  input.published
    ? 'Saved. The shop shows the change now.'
    : 'Saved. The product is not published yet.';
