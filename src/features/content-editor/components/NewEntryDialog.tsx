import { CreateDialog, StaffForm, staffStyles as styles } from '@/features/staff';
import { createEntry } from '../actions';
import type { Field, ProductChoice } from '../fields';
import type { ContentTypeInfo } from '../types';
import { ContentFields } from './ContentFields';
import { EntryAside } from './EntryAside';

interface Props {
  type: ContentTypeInfo;
  // The list's name, when it shows part of a type, like Category pages.
  label?: string;
  products?: ProductChoice[];
  variant?: 'primary' | 'secondary';
}

// New entry opens the type's own fields full screen, so the whole entry is written before it
// is saved. It is saved as a draft and opens in the editor to preview and publish.
// The parts of a long form, as ContentFields draws them: the fields before the first heading
// are General.
const sectionsOf = (fields: Field[]) => {
  if (!fields.some((field) => field.kind === 'section')) return [];
  const labels = fields[0]?.kind === 'section' ? [] : ['General'];
  for (const field of fields) if (field.kind === 'section') labels.push(field.label);
  return labels.map((name, index) => ({
    label: name,
    target: `[data-section-group="${index}"]`,
  }));
};

export function NewEntryDialog({ type, label, products, variant }: Props) {
  const form = `new-entry-${type.type}`;
  const fields = type.fields as Field[];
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
      sections={sectionsOf(fields)}
      aside={<EntryAside form={form} fields={fields} required={type.required ?? []} />}
    >
      <StaffForm id={form} action={createEntry}>
        <input type="hidden" name="type" value={type.type} />
        <section className={`${styles.panel} ${styles.stack}`} aria-label="The entry">
          <ContentFields fields={fields} data={{}} products={products} />
        </section>
      </StaffForm>
    </CreateDialog>
  );
}
