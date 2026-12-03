import 'server-only';
import { revalidatePath } from 'next/cache';
import { failed, staffApi, text } from '@/features/staff';
import { productFromForm } from './product-form';
import type { ProductInput } from './types';
import { uploadPhoto } from './upload.server';

export const problemOf = (error: unknown) => {
  const message = (error as { message?: unknown } | undefined)?.message;
  return Array.isArray(message)
    ? message.join('\n')
    : String(message ?? 'That did not work. Try again.');
};

// Saves the product part of the product page; stops with the problem if it can't.
export async function storeProduct(form: FormData): Promise<{ page: string; input: ProductInput }> {
  const productId = text(form, 'id') ?? '';
  const page = `/admin/products/${productId}/`;
  const api = await staffApi();
  const { data: current } = await api.GET('/admin/products/{id}', {
    params: { path: { id: productId } },
  });
  if (!current) failed('/admin/products/', 'That product no longer exists');

  const upload = await uploadPhoto(form, 'newPhoto');
  if (!upload.ok) failed(page, upload.problem);
  const { input, problems } = productFromForm(current, form, upload.photo);
  if (problems.length > 0) failed(page, problems.join('\n'));

  const { error } = await api.PUT('/admin/products/{id}', {
    params: { path: { id: productId } },
    body: input,
  });
  if (error) failed(page, problemOf(error));
  revalidatePath('/admin/products/');
  return { page, input };
}

export const savedText = (input: ProductInput) =>
  input.published
    ? 'Saved. The shop shows the change now.'
    : 'Saved. The product is not published yet.';
