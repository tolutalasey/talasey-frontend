import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { activityLines } from '@/features/admin';
import {
  getProductPageExtras,
  ProductPageAside,
  ProductPageSections,
  ProductSellingFields,
  ProductStudio,
  saveProductPage,
} from '@/features/product-page-admin';
import { NotAllowed, Notice, startStaffCheck, staffApi } from '@/features/staff';

export const metadata: Metadata = { title: 'Edit product' };

interface Props {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ message?: string; error?: string }>;
}

export default async function EditProduct({ params, searchParams }: Props) {
  const [{ id }, { message, error }] = await Promise.all([params, searchParams]);
  const access = startStaffCheck('admin', 'catalogue');
  const api = await staffApi();
  const [
    { data: product },
    { data: categories = [] },
    { data: colourSets = [] },
    { data: changes = [] },
  ] = await Promise.all([
    api.GET('/admin/products/{id}', { params: { path: { id } } }),
    api.GET('/admin/categories'),
    api.GET('/admin/colour-sets'),
    api.GET('/admin/audit', { params: { query: { subject: 'product', subjectId: id, limit: 3 } } }),
  ]);
  if (!(await access).allowed) return <NotAllowed />;
  if (!product) notFound();
  const page = await getProductPageExtras(product);
  const description = typeof page.words.description === 'string' ? page.words.description : null;
  return (
    <ProductStudio
      notice={<Notice message={message} error={error} />}
      product={{ ...product, description }}
      categories={categories}
      colourSets={colourSets}
      action={saveProductPage}
      activity={activityLines(changes)}
      sellingFields={<ProductSellingFields page={page} />}
      pageSections={<ProductPageSections page={page} />}
      asideSections={<ProductPageAside productId={product.id} page={page} form="product-form" />}
    />
  );
}
