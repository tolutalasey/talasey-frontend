import type { Metadata } from 'next';
import { CatalogueTransfer, PhotosFromFolder } from '@/features/admin';
import { OldWordsPanel } from '@/features/product-page-admin';
import { NotAllowed, Notice, PageHeader, requireStaff } from '@/features/staff';

export const metadata: Metadata = { title: 'Import and export' };

interface Props {
  searchParams: Promise<{ message?: string; error?: string; after?: string }>;
}

export default async function CatalogueImportExport({ searchParams }: Props) {
  const { message, error, after } = await searchParams;
  if (!(await requireStaff('admin', 'catalogue')).allowed) return <NotAllowed />;
  return (
    <>
      <PageHeader
        title="Import and export"
        description="Download the catalogue as a spreadsheet, or upload one to change many products at once."
      />
      <Notice message={message} error={error} />
      <CatalogueTransfer />
      <PhotosFromFolder />
      <OldWordsPanel after={after} />
    </>
  );
}
