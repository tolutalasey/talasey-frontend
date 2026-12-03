import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { toProduct } from '@/api-client';
import { KeepScroll, previewStyles } from '@/features/live-preview';
import { staffApi } from '@/features/staff';
import { ProductRoute } from '../../../products/[handle]/product-route';

export const metadata: Metadata = {
  title: 'Product preview',
  robots: { index: false, follow: false },
};

// Staff only: the product page as it will look, shown beside the product editor even before the
// product is on the shop.
export const instant = false;

type Props = PageProps<'/preview/product/[id]'>;

export default async function ProductPreview({ params, searchParams }: Props) {
  const { id } = await params;
  const { data } = await (
    await staffApi()
  ).GET('/admin/products/{id}/as-shown', { params: { path: { id } } });
  if (!data) notFound();
  const product = toProduct(data);
  return (
    <>
      <ProductRoute handle={product.handle} query={await searchParams} shown={product} />
      <p className={previewStyles.badge}>Preview</p>
      <KeepScroll id={id} />
    </>
  );
}
