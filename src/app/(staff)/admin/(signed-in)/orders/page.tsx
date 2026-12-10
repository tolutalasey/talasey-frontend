import type { Metadata } from 'next';
import { OrderRow, type OrderSummary } from '@/features/admin';
import {
  EmptyState,
  LiveList,
  NotAllowed,
  OrdersIcon,
  PageHeader,
  startStaffCheck,
  SearchIcon,
  staffApi,
} from '@/features/staff';

export const metadata: Metadata = { title: 'Orders' };

const VIEWS = {
  all: { label: 'All', keep: () => true },
  pallet: { label: 'Pallet', keep: (order: OrderSummary) => order.shipment === 'pallet' },
  parcel: { label: 'Parcel', keep: (order: OrderSummary) => order.shipment !== 'pallet' },
  rebook: {
    label: 'To rebook',
    keep: (order: OrderSummary) => order.dayStatus === 'needs-rebooking',
  },
  refunds: {
    label: 'Refunds',
    keep: (order: OrderSummary) => order.paymentStatus !== 'paid',
  },
} as const;

type View = keyof typeof VIEWS;

const PAGE_SIZE = 30;

export default async function Orders() {
  const access = startStaffCheck('admin', 'orders');
  const { data: orders = [] } = await (await staffApi()).GET('/admin/orders');
  if (!(await access).allowed) return <NotAllowed />;
  return (
    <>
      <PageHeader
        title="Orders"
        description="Every order placed on the shop, newest first. Open one to manage its delivery day or refund it."
      />
      <LiveList
        label="Orders"
        pageSize={PAGE_SIZE}
        tabs={(Object.keys(VIEWS) as View[]).map((key) => ({ key, label: VIEWS[key].label }))}
        search={{
          param: 'q',
          label: 'Find an order',
          placeholder: 'Order number, name or postcode',
        }}
        noRows={
          <EmptyState icon={<OrdersIcon />} title="No orders yet">
            Orders appear here the moment a customer pays.
          </EmptyState>
        }
        noMatch={
          <EmptyState icon={<SearchIcon />} title="No orders match">
            Try another search, or show all orders.
          </EmptyState>
        }
        rows={orders.map((order) => ({
          id: order.id,
          text: `#${order.number} ${order.name} ${order.postcode}`,
          tags: (Object.keys(VIEWS) as View[])
            .filter((key) => VIEWS[key].keep(order))
            .map((key) => `show:${key}`),
          node: <OrderRow order={order} />,
        }))}
      />
    </>
  );
}
