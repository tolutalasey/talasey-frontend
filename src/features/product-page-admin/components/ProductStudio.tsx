import type { ComponentProps } from 'react';
import { ProductEditor, type AdminProduct } from '@/features/admin';
import { EditorStudio, LivePreview, PickProvider } from '@/features/content-editor';
import { Button } from '@/ui/Button/Button';

const FORM = 'product-form';

const TABS = [
  { id: 'details', label: 'Details' },
  { id: 'prices', label: 'Prices' },
  { id: 'photos', label: 'Photos' },
  { id: 'words', label: 'Page words' },
  { id: 'selling', label: 'Selling' },
];

const statusOf = (product: AdminProduct) =>
  !product.published
    ? 'Not on the shop yet'
    : product.sellOnline
      ? 'On the shop'
      : 'On the shop, not sold online';

// The product's page on the left, as shoppers will see it, and its editor on the right.
export function ProductStudio(props: ComponentProps<typeof ProductEditor>) {
  const { product } = props;
  return (
    <PickProvider>
      <EditorStudio
        back={{ href: '/admin/products/', label: 'Products' }}
        title={product.title}
        status={statusOf(product)}
        actions={
          <Button type="submit" form={FORM}>
            Save product
          </Button>
        }
        preview={
          <LivePreview
            src={`/preview/product/${product.id}/`}
            livePath={product.published ? `/products/${product.handle}/` : null}
            formId={FORM}
          />
        }
        tabs={TABS}
      >
        <ProductEditor {...props} compact />
      </EditorStudio>
    </PickProvider>
  );
}
