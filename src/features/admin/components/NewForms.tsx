import { SelectField } from '@/ui/SelectField/SelectField';
import { TextAreaField } from '@/ui/TextAreaField/TextAreaField';
import { TextField } from '@/ui/TextField/TextField';
import { StaffForm, staffStyles as styles } from '@/features/staff';
import { addCategory, addColourSet, addSample, addZone } from '../actions';
import { categoryTree } from '../categories';
import type { Category } from '../types';

// The forms the Add dialogs hold. Each id is what its dialog's button sends.
export const NEW_FORMS = {
  category: 'new-category',
  colourSet: 'new-colour-set',
  zone: 'new-zone',
  sample: 'new-sample',
} as const;

export function NewCategoryForm({ categories }: { categories: Category[] }) {
  const parents = categoryTree(categories).map(({ category, depth }) => ({
    value: category.id,
    label: `${'— '.repeat(depth)}${category.name}`,
  }));
  return (
    <StaffForm id={NEW_FORMS.category} action={addCategory} className={styles.stack}>
      <TextField
        label="Name"
        name="name"
        isRequired
        description="As shoppers see it, like Porcelain Paving"
      />
      <SelectField
        label="Sits inside"
        name="parentId"
        options={parents}
        defaultValue=""
        emptyLabel="Nothing: a top-level category"
      />
    </StaffForm>
  );
}

export function NewColourSetForm() {
  return (
    <StaffForm id={NEW_FORMS.colourSet} action={addColourSet} className={styles.stack}>
      <TextField label="Name" name="name" isRequired />
      <TextAreaField
        label="Colours"
        name="colours"
        rows={7}
        description="One per line: the name, a comma, then the screen colour, like: Jet black (RAL 9005), #0A0A0A"
      />
    </StaffForm>
  );
}

export function NewZoneForm() {
  return (
    <StaffForm id={NEW_FORMS.zone} action={addZone} className={styles.stack}>
      <TextField
        label="Zone name"
        name="zone"
        description="Lower-case words with hyphens, like north-east"
        isRequired
      />
      <TextField
        label="Postcode areas"
        name="areas"
        description="The letters at the start of the postcode, separated by spaces, like M SK OL"
      />
      <TextAreaField
        label="Rates"
        name="rates"
        rows={5}
        description="One per line: pallet or parcel, the heaviest weight in kg, the price in pounds. Like: pallet, 1000, 65.00"
      />
      <div className={styles.row}>
        <TextField label="Pallets a day" name="palletsPerDay" inputMode="numeric" />
        <TextField label="Working days' notice" name="leadTimeDays" inputMode="numeric" />
      </div>
    </StaffForm>
  );
}

export function NewSampleForm() {
  return (
    <StaffForm id={NEW_FORMS.sample} action={addSample} className={styles.stack}>
      <TextField
        label="Product"
        name="productHandle"
        description="The end of its web address, like silver-grey-porcelain-paving"
        isRequired
      />
      <TextField label="Sample" name="label" description="Like the colour: Buff" isRequired />
    </StaffForm>
  );
}
