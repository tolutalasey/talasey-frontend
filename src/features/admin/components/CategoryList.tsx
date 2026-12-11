import { RowActions } from '@/features/staff';
import { Table } from '@/ui/Table/Table';
import { VisuallyHidden } from '@/ui/VisuallyHidden/VisuallyHidden';
import NextLink from 'next/link';
import { deleteCategory } from '../actions';
import { categoryTree } from '../categories';
import type { Category } from '../types';

const afterDelete = (category: Category) =>
  category.children > 0
    ? `Move or delete the ${category.children} categories inside it first.`
    : category.products > 0
      ? `Its ${category.products} products are left without a category. You can bring it back from the change log.`
      : 'No products are in it. You can bring it back from the change log.';

// Every category, indented under the one it sits in, with how many products each holds.
export function CategoryList({ categories }: { categories: Category[] }) {
  return (
    <Table caption={`${categories.length} categories`}>
      <thead>
        <tr>
          <th scope="col">Category</th>
          <th scope="col">Web address</th>
          <th scope="col">Products</th>
          <th scope="col">
            <VisuallyHidden>Actions</VisuallyHidden>
          </th>
        </tr>
      </thead>
      <tbody>
        {categoryTree(categories).map(({ category, depth }) => (
          <tr key={category.id}>
            <th
              scope="row"
              style={{ paddingInlineStart: `calc(var(--space-4) + ${depth * 1.5}rem)` }}
            >
              {depth > 0 && <span aria-hidden="true">└ </span>}
              <NextLink href={`/admin/categories/${category.id}/`}>{category.name}</NextLink>
            </th>
            <td>{category.handle}</td>
            <td>
              <NextLink href={`/admin/products/?category=${category.id}`}>
                {category.products} products
              </NextLink>
            </td>
            <td>
              <RowActions
                name={category.name}
                editHref={`/admin/categories/${category.id}/`}
                remove={deleteCategory}
                fields={{ id: category.id }}
                afterDelete={afterDelete(category)}
              />
            </td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}
