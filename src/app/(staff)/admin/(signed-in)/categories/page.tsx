import type { Metadata } from 'next';
import { CategoryEditor, CategoryList } from '@/features/admin';
import { NotAllowed, Notice, PageHeader, requireStaff, staffApi } from '@/features/staff';

export const metadata: Metadata = { title: 'Categories' };

interface Props {
  searchParams: Promise<{ message?: string; error?: string }>;
}

export default async function Categories({ searchParams }: Props) {
  const { message, error } = await searchParams;
  if (!(await requireStaff('admin', 'catalogue')).allowed) return <NotAllowed />;
  const { data: categories = [] } = await (await staffApi()).GET('/admin/categories');
  return (
    <>
      <PageHeader
        title="Categories"
        description="How products are grouped. Choose a product's category on its page; range pages list products by category."
      />
      <Notice message={message} error={error} />
      <h2>Add a category</h2>
      <CategoryEditor categories={categories} />
      <CategoryList categories={categories} />
    </>
  );
}
