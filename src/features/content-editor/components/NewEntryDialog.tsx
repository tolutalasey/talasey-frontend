import { CreateDialog, StaffForm, staffStyles as styles } from '@/features/staff';
import { createEntry } from '../actions';
import type { Field, ProductChoice } from '../fields';
import type { ContentTypeInfo } from '../types';
import { ContentFields } from './ContentFields';

interface Props {
  type: ContentTypeInfo;
  // The list's name, when it shows part of a type, like Category pages.
  label?: string;
  products?: ProductChoice[];
  variant?: 'primary' | 'secondary';
}

// New entry opens the type's own fields full screen, so the whole entry is written before it
// is saved. It is saved as a draft and opens in the editor to preview and publish.
export function NewEntryDialog({ type, label, products, variant }: Props) {
  const form = `new-entry-${type.type}`;
  return (
    <CreateDialog
      size="full"
      label={type.singleton ? 'Start a draft' : 'New entry'}
      title={type.singleton ? `${label ?? type.label}: new draft` : 'New entry'}
      eyebrow={`Content / ${label ?? type.label}`}
      description="Saved as a draft. Nothing reaches the site until you publish it."
      form={form}
      submitLabel="Create draft"
      noun="entry"
      variant={variant}
    >
      <StaffForm id={form} action={createEntry}>
        <input type="hidden" name="type" value={type.type} />
        <section className={`${styles.panel} ${styles.stack}`} aria-label="The entry">
          <ContentFields fields={type.fields as Field[]} data={{}} products={products} />
        </section>
      </StaffForm>
    </CreateDialog>
  );
}
