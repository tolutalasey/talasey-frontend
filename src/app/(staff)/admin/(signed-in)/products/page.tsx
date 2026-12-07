import type { Metadata } from 'next';
import {
  NEW_PRODUCT_FORM,
  NEW_PRODUCT_SECTIONS,
  NewProductAside,
  NewProductForm,
  PRODUCT_VIEWS,
  ProductList,
  type ProductView,
} from '@/features/admin';
import {
  CreateDialog,
  NotAllowed,
  Notice,
  PageHeader,
  requireStaff,
  staffApi,
} from '@/features/staff';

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
          <CreateDialog
            size="full"
            label="Add product"
            title="New product"
            eyebrow="Shop / Products"
            description="It starts hidden, so nothing reaches the shop until you show it. Its page opens next, for more options, swatches and the words under the photos."
            form={NEW_PRODUCT_FORM}
            submitLabel="Create product"
            noun="product"
            sections={NEW_PRODUCT_SECTIONS}
            aside={<NewProductAside form={NEW_PRODUCT_FORM} />}
          >
            <NewProductForm categories={categories} />
          </CreateDialog>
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
