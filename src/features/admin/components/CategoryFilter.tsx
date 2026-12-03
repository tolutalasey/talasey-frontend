'use client';

import { staffStyles as styles } from '@/features/staff/client';

interface Props {
  categories: { id: string; name: string }[];
  value?: string;
}

export function CategoryFilter({ categories, value }: Props) {
  return (
    <select
      name="category"
      defaultValue={value ?? ''}
      aria-label="Category"
      className={styles.filterSelect}
      onChange={(event) => event.currentTarget.form?.requestSubmit()}
    >
      <option value="">All categories</option>
      {categories.map((category) => (
        <option key={category.id} value={category.id}>
          {category.name}
        </option>
      ))}
    </select>
  );
}
