import type { Metadata } from 'next';
import { NEW_FORMS, NewZoneForm, ZoneList } from '@/features/admin';
import {
  CreateDialog,
  DeliveryIcon,
  NotAllowed,
  Notice,
  PageHeader,
  startStaffCheck,
  staffApi,
} from '@/features/staff';

export const metadata: Metadata = { title: 'Delivery' };

interface Props {
  searchParams: Promise<{ message?: string; error?: string }>;
}

export default async function Delivery({ searchParams }: Props) {
  const { message, error } = await searchParams;
  const access = startStaffCheck('admin', 'delivery');
  const { data: zones = [] } = await (await staffApi()).GET('/admin/delivery/zones');
  if (!(await access).allowed) return <NotAllowed />;
  return (
    <>
      <PageHeader
        title="Delivery"
        description="Postcode areas, what delivery costs in each, and the days pallets go out."
        actions={
          <CreateDialog
            label="Add zone"
            title="New delivery zone"
            eyebrow="Delivery"
            description="New quotes use it as soon as it's added."
            form={NEW_FORMS.zone}
            submitLabel="Add zone"
            busyLabel="Adding…"
            noun="zone"
            icon={<DeliveryIcon />}
          >
            <NewZoneForm />
          </CreateDialog>
        }
      />
      <Notice message={message} error={error} />
      <ZoneList zones={zones} />
    </>
  );
}
