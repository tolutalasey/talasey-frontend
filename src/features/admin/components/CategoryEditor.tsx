import { Button } from '@/ui/Button/Button';
import { SelectField } from '@/ui/SelectField/SelectField';
import { TextField } from '@/ui/TextField/TextField';
import { staffStyles as styles } from '@/features/staff';
import { saveCategory } from '../actions';
import { categoryAndBelow, categoryTree } from '../categories';
import type { Category } from '../types';

interface Props {
  categories: Category[];
  category?: Category;
}

// A name and where it sits. A category can't go inside itself or one of its own.
export function CategoryEditor({ categories, category }: Props) {
  const own = category ? categoryAndBelow(categories, category.id) : new Set<string>();
  const parents = categoryTree(categories)
    .filter(({ category: other }) => !own.has(other.id))
    .map(({ category: other, depth }) => ({
      value: other.id,
      label: `${'— '.repeat(depth)}${other.name}`,
    }));
  return (
    <form action={saveCategory} className={`${styles.panel} ${styles.stack}`}>
      {category && <input type="hidden" name="id" value={category.id} />}
      <TextField
        label="Name"
        name="name"
        defaultValue={category?.name}
        isRequired
        description="As shoppers see it, like Porcelain Paving"
      />
      <SelectField
        label="Sits inside"
        name="parentId"
        options={parents}
        defaultValue={category?.parentId ?? ''}
        emptyLabel="Nothing: a top-level category"
      />
      {category && (
        <p className={styles.muted}>
          Its web address stays {category.handle}, so links to it keep working.
        </p>
      )}
      <div className={styles.actions}>
        <Button type="submit">{category ? 'Save' : 'Add category'}</Button>
      </div>
    </form>
  );
}
