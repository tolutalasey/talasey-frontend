import type { Metadata } from 'next';
import { NEW_FORMS, NewSampleForm, SamplesAdmin } from '@/features/admin';
import {
  CreateDialog,
  NotAllowed,
  Notice,
  PageHeader,
  requireStaff,
  SampleIcon,
  staffApi,
} from '@/features/staff';

export const metadata: Metadata = { title: 'Samples' };

interface Props {
  searchParams: Promise<{ message?: string; error?: string }>;
}

export default async function Samples({ searchParams }: Props) {
  const { message, error } = await searchParams;
  if (!(await requireStaff('admin', 'orders')).allowed) return <NotAllowed />;
  const api = await staffApi();
  const [{ data: waiting = [] }, { data: sent = [] }, { data: offers = [] }] = await Promise.all([
    api.GET('/admin/samples/requests', { params: { query: { status: 'new' } } }),
    api.GET('/admin/samples/requests', { params: { query: { status: 'dispatched' } } }),
    api.GET('/admin/samples/offers'),
  ]);
  return (
    <>
      <PageHeader
        title="Samples"
        description="The samples shoppers can order. Sample orders now arrive in Orders; requests from before are listed here."
        actions={
          <CreateDialog
            label="Add sample"
            title="New sample"
            eyebrow="Samples"
            description="The shop offers it as soon as it's added."
            form={NEW_FORMS.sample}
            submitLabel="Add sample"
            busyLabel="Adding…"
            noun="sample"
            icon={<SampleIcon />}
          >
            <NewSampleForm />
          </CreateDialog>
        }
      />
      <Notice message={message} error={error} />
      <SamplesAdmin waiting={waiting} sent={sent} offers={offers} />
    </>
  );
}
