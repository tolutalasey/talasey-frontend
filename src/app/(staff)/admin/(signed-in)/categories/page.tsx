import type { Metadata } from 'next';
import { CategoryList, NEW_FORMS, NewCategoryForm } from '@/features/admin';
import {
  CreateDialog,
  LayersIcon,
  NotAllowed,
  Notice,
  PageHeader,
  startStaffCheck,
  staffApi,
} from '@/features/staff';

export const metadata: Metadata = { title: 'Categories' };

interface Props {
  searchParams: Promise<{ message?: string; error?: string }>;
}

export default async function Categories({ searchParams }: Props) {
  const { message, error } = await searchParams;
  const access = startStaffCheck('admin', 'catalogue');
  const { data: categories = [] } = await (await staffApi()).GET('/admin/categories');
  if (!(await access).allowed) return <NotAllowed />;
  return (
    <>
      <PageHeader
        title="Categories"
        description="How products are grouped. Choose a product's category on its page; range pages list products by category."
        actions={
          <CreateDialog
            label="Add category"
            title="New category"
            eyebrow="Categories"
            description="Its web address is made from the name."
            form={NEW_FORMS.category}
            submitLabel="Add category"
            busyLabel="Adding…"
            noun="category"
            icon={<LayersIcon />}
          >
            <NewCategoryForm categories={categories} />
          </CreateDialog>
        }
      />
      <Notice message={message} error={error} />
      <CategoryList categories={categories} />
    </>
  );
}
