import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CategoryEditor } from '@/features/admin';
import { NotAllowed, Notice, PageHeader, requireStaff, staffApi } from '@/features/staff';

export const metadata: Metadata = { title: 'Edit category' };

interface Props {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ message?: string; error?: string }>;
}

export default async function EditCategory({ params, searchParams }: Props) {
  const [{ id }, { message, error }] = await Promise.all([params, searchParams]);
  if (!(await requireStaff('admin', 'catalogue')).allowed) return <NotAllowed />;
  const { data: categories = [] } = await (await staffApi()).GET('/admin/categories');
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
