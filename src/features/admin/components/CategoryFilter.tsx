'use client';

import { staffStyles as styles } from '@/features/staff/client';

interface Props {
  choices: { id: string; name: string }[];
  value?: string;
}

export function CategoryFilter({ choices, value }: Props) {
  return (
    <select
      name="category"
      defaultValue={value ?? ''}
      aria-label="Category"
      className={styles.filterSelect}
      onChange={(event) => event.currentTarget.form?.requestSubmit()}
    >
      <option value="">All categories</option>
      {choices.map((category) => (
        <option key={category.id} value={category.id}>
          {category.name}
        </option>
      ))}
    </select>
  );
}
