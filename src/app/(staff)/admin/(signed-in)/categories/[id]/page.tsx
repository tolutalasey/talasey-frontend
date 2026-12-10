import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CategoryEditor } from '@/features/admin';
import { NotAllowed, Notice, PageHeader, startStaffCheck, staffApi } from '@/features/staff';

export const metadata: Metadata = { title: 'Edit category' };

interface Props {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ message?: string; error?: string }>;
}

export default async function EditCategory({ params, searchParams }: Props) {
  const [{ id }, { message, error }] = await Promise.all([params, searchParams]);
  const access = startStaffCheck('admin', 'catalogue');
  const { data: categories = [] } = await (await staffApi()).GET('/admin/categories');
  if (!(await access).allowed) return <NotAllowed />;
  const category = categories.find((each) => each.id === id);
  if (!category) notFound();
  return (
    <>
      <PageHeader
        back={{ href: '/admin/categories/', label: 'Categories' }}
        title={category.name}
      />
      <Notice message={message} error={error} />
      <CategoryEditor categories={categories} category={category} />
    </>
  );
}
