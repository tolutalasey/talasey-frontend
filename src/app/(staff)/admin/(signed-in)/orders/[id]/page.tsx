import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { OrderDetail, OrderSummaryBadges } from '@/features/admin';
import { NotAllowed, Notice, PageHeader, startStaffCheck, staffApi } from '@/features/staff';

export const metadata: Metadata = { title: 'Order' };

interface Props {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ message?: string; error?: string }>;
}

export default async function OrderPage({ params, searchParams }: Props) {
  const [{ id }, { message, error }] = await Promise.all([params, searchParams]);
  const access = startStaffCheck('admin', 'orders');
  const { data: order } = await (
    await staffApi()
  ).GET('/admin/orders/{id}', {
    params: { path: { id } },
  });
  if (!(await access).allowed) return <NotAllowed />;
  if (!order) notFound();
  return (
    <>
      <PageHeader
        back={{ href: '/admin/orders/', label: 'Orders' }}
        title={`Order #${order.number}`}
        meta={<OrderSummaryBadges order={order} />}
      />
      <Notice message={message} error={error} />
      <OrderDetail order={order} />
    </>
  );
}
