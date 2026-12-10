import type { Metadata } from 'next';
import { NEW_PROMOTION_FORM, NewPromotionForm, PromotionsAdmin } from '@/features/admin';
import {
  CreateDialog,
  NotAllowed,
  Notice,
  PageHeader,
  startStaffCheck,
  staffApi,
} from '@/features/staff';

export const metadata: Metadata = { title: 'Promotions' };

interface Props {
  searchParams: Promise<{ message?: string; error?: string }>;
}

export default async function Promotions({ searchParams }: Props) {
  const { message, error } = await searchParams;
  const access = startStaffCheck('admin', 'catalogue');
  const { data: promotions = [] } = await (await staffApi()).GET('/admin/promotions');
  if (!(await access).allowed) return <NotAllowed />;
  const now = new Date();
  return (
    <>
      <PageHeader
        title="Promotions"
        description="Discount codes and sales, with when they start and end."
        actions={
          <CreateDialog
            size="full"
            label="Add promotion"
            title="New promotion"
            eyebrow="Shop / Promotions"
            description="Shoppers get the best money-off promotion they qualify for, never two at once. Free delivery adds on top."
            form={NEW_PROMOTION_FORM}
            submitLabel="Add promotion"
            busyLabel="Adding…"
            noun="promotion"
          >
            <NewPromotionForm now={now} />
          </CreateDialog>
        }
      />
      <Notice message={message} error={error} />
      <PromotionsAdmin promotions={promotions} now={now} />
    </>
  );
}
