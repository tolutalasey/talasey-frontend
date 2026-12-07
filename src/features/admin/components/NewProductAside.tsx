'use client';

import { ReadyChecklist, useLiveForm, valueOf } from '@/features/staff/client';

// Beside the New product form: what the shop still needs, ticked off while it is filled in.
export function NewProductAside({ form: id }: { form: string }) {
  const form = useLiveForm(id);
  return (
    <ReadyChecklist
      title="Ready for the shop"
      items={[
        { label: 'Name', done: Boolean(valueOf(form, 'title')) },
        { label: 'Category', done: Boolean(valueOf(form, 'categoryId')) },
        { label: 'Main photo', done: Boolean(valueOf(form, 'newPhotos')) },
        { label: 'Price', done: Boolean(valueOf(form, 'price')) },
        { label: 'Description', done: Boolean(valueOf(form, 'description')), optional: true },
      ]}
      note="You can create it now and finish later. It stays hidden until you show it."
    />
  );
}
