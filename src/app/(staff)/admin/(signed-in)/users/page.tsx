import type { Metadata } from 'next';
import { ADD_STAFF_FORM, AddStaffForm, StaffAccounts } from '@/features/admin';
import {
  CreateDialog,
  NotAllowed,
  Notice,
  PageHeader,
  requireStaff,
  staffApi,
  TeamIcon,
} from '@/features/staff';

export const metadata: Metadata = { title: 'Staff' };

interface Props {
  searchParams: Promise<{ message?: string; error?: string }>;
}

export default async function Users({ searchParams }: Props) {
  const { message, error } = await searchParams;
  if (!(await requireStaff('admin', 'users')).allowed) return <NotAllowed />;
  const { data: accounts = [] } = await (await staffApi()).GET('/admin/users');
  return (
    <>
      <PageHeader
        title="Staff"
        description="Who can sign in, what each person can do, and their passwords."
        actions={
          <CreateDialog
            label="Add someone"
            title="Add someone"
            eyebrow="Staff"
            description="They sign in with this email and password."
            form={ADD_STAFF_FORM}
            submitLabel="Add account"
            busyLabel="Adding…"
            noun="account"
            icon={<TeamIcon />}
          >
            <AddStaffForm />
          </CreateDialog>
        }
      />
      <Notice message={message} error={error} />
      <StaffAccounts accounts={accounts} />
    </>
  );
}
