import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { BespokePricing, formFromConfig } from '@/features/admin';
import { NotAllowed, PageHeader, startStaffCheck, staffApi } from '@/features/staff';

export const metadata: Metadata = { title: 'Made-to-measure pricing' };

interface Props {
  params: Promise<{ id: string }>;
}

export default async function BespokePricingPage({ params }: Props) {
  const { id } = await params;
  const access = startStaffCheck('admin', 'catalogue');
  const { data: product } = await (
    await staffApi()
  ).GET('/admin/products/{id}', { params: { path: { id } } });
  if (!(await access).allowed) return <NotAllowed />;
  if (!product) notFound();
  return (
    <>
      <PageHeader
        back={{ href: `/admin/products/${id}/`, label: product.title }}
        eyebrow="Made-to-measure pricing"
        title={product.title}
        description="The sizes shoppers can order, the price formula, and a calculator to test it."
      />
      <BespokePricing productId={id} values={formFromConfig(product.bespoke)} />
    </>
  );
}
