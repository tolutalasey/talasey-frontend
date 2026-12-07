import type { Metadata } from 'next';
import { ColourSetList, NEW_FORMS, NewColourSetForm } from '@/features/admin';
import {
  CreateDialog,
  NotAllowed,
  Notice,
  PageHeader,
  requireStaff,
  staffApi,
  SwatchIcon,
} from '@/features/staff';

export const metadata: Metadata = { title: 'Colour sets' };

interface Props {
  searchParams: Promise<{ message?: string; error?: string }>;
}

export default async function ColourSets({ searchParams }: Props) {
  const { message, error } = await searchParams;
  if (!(await requireStaff('admin', 'catalogue')).allowed) return <NotAllowed />;
  const { data: sets = [] } = await (await staffApi()).GET('/admin/colour-sets');
  return (
    <>
      <PageHeader
        title="Colour sets"
        description="The colours shoppers choose from on Colour choice (1B) products. One set can serve many products."
        actions={
          <CreateDialog
            label="Add colour set"
            title="New colour set"
            eyebrow="Colour sets"
            description="You can add each colour's photo after it's created."
            form={NEW_FORMS.colourSet}
            submitLabel="Add colour set"
            busyLabel="Adding…"
            noun="colour set"
            icon={<SwatchIcon />}
          >
            <NewColourSetForm />
          </CreateDialog>
        }
      />
      <Notice message={message} error={error} />
      <ColourSetList sets={sets} />
    </>
  );
}
