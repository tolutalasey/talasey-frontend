import type { Metadata } from 'next';
import { createProduct, PRODUCT_VIEWS, ProductList, type ProductView } from '@/features/admin';
import {
  CreateMenu,
  NotAllowed,
  Notice,
  PageHeader,
  requireStaff,
  SaveButton,
  StaffForm,
  staffApi,
} from '@/features/staff';
import { TextField } from '@/ui/TextField/TextField';

export const metadata: Metadata = { title: 'Products' };

interface Props {
  searchParams: Promise<{
    search?: string;
    category?: string;
    show?: string;
    page?: string;
    message?: string;
    error?: string;
  }>;
}

export default async function Products({ searchParams }: Props) {
  const { search, category, show, page, message, error } = await searchParams;
  if (!(await requireStaff('admin', 'catalogue')).allowed) return <NotAllowed />;
  const view: ProductView = show && show in PRODUCT_VIEWS ? (show as ProductView) : 'all';
  const api = await staffApi();
  const [{ data: products = [] }, { data: categories = [] }] = await Promise.all([
    api.GET('/admin/products', { params: { query: { search } } }),
    api.GET('/admin/categories'),
  ]);
  return (
    <>
      <PageHeader
        title="Products"
        description="Everything on the shop. Hidden products stay off the shop until you show them."
        actions={
          <CreateMenu label="Add product">
            <StaffForm id="new-product" action={createProduct}>
              <TextField label="Product name" name="title" isRequired autoFocus />
              <SaveButton form="new-product" label="Create and edit" busyLabel="Creating…" />
            </StaffForm>
          </CreateMenu>
        }
      />
      <Notice message={message} error={error} />
      <ProductList
        products={products}
        categories={categories}
        view={view}
        search={search}
        category={category}
        page={page}
      />
    </>
  );
}
