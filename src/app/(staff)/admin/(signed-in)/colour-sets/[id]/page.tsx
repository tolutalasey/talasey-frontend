import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ColourSetEditor } from '@/features/admin';
import { NotAllowed, Notice, PageHeader, startStaffCheck, staffApi } from '@/features/staff';

export const metadata: Metadata = { title: 'Edit colour set' };

interface Props {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ message?: string; error?: string }>;
}

export default async function EditColourSet({ params, searchParams }: Props) {
  const [{ id }, { message, error }] = await Promise.all([params, searchParams]);
  const access = startStaffCheck('admin', 'catalogue');
  const { data: set } = await (
    await staffApi()
  ).GET('/admin/colour-sets/{id}', {
    params: { path: { id } },
  });
  if (!(await access).allowed) return <NotAllowed />;
  if (!set) notFound();
  return (
    <>
      <PageHeader back={{ href: '/admin/colour-sets/', label: 'Colour sets' }} title={set.name} />
      <Notice message={message} error={error} />
      <ColourSetEditor set={set} />
    </>
  );
}
