import { Checkbox } from '@/ui/Checkbox/Checkbox';
import { SelectField } from '@/ui/SelectField/SelectField';
import { TextAreaField } from '@/ui/TextAreaField/TextAreaField';
import { TextField } from '@/ui/TextField/TextField';
import { PhotosPicker, StaffForm, staffStyles as styles } from '@/features/staff';
import { createProduct } from '../actions';
import { categoryTree } from '../categories';
import { PAGE_TYPES, type Category } from '../types';

export const NEW_PRODUCT_FORM = 'new-product';

export const NEW_PRODUCT_SECTIONS = [
  { label: 'Details', target: '#new-product-details' },
  { label: 'Photos', target: '#new-product-photos' },
  { label: 'Price', target: '#new-product-option' },
  { label: 'How it sells', target: '#new-product-sells' },
];

// The New product dialog: enough to make a real product in one go. More options, swatches,
// page words and the rest are on the product's own page afterwards.
export function NewProductForm({ categories }: { categories: Category[] }) {
  return (
    <StaffForm id={NEW_PRODUCT_FORM} action={createProduct} className={styles.stack}>
      <section
        id="new-product-details"
        className={styles.panel}
        aria-labelledby="new-product-details-title"
      >
        <h2 id="new-product-details-title">Details</h2>
        <div className={styles.fields}>
          <TextField label="Product name" name="title" isRequired />
          <SelectField
            label="Category"
            name="categoryId"
            defaultValue=""
            emptyLabel="No category yet"
            options={categoryTree(categories).map(({ category, depth }) => ({
              value: category.id,
              label: `${'— '.repeat(depth)}${category.name}`,
            }))}
          />
          <div className={styles.wide}>
            <TextAreaField
              label="Description"
              name="description"
              rows={4}
              description="The words under the product name on its page"
            />
          </div>
        </div>
      </section>

      <section
        id="new-product-photos"
        className={styles.panel}
        aria-labelledby="new-product-photos-title"
      >
        <h2 id="new-product-photos-title">Photos</h2>
        <PhotosPicker
          name="newPhotos"
          label="Add photos"
          maxMegabytes={80}
          hint="Several at once. The first is the main photo; change the order on the product's page."
        />
      </section>

      <section
        id="new-product-option"
        className={styles.panel}
        aria-labelledby="new-product-option-title"
      >
        <h2 id="new-product-option-title">Price</h2>
        <p>
          Prices include VAT. Leave the price empty if you don&rsquo;t have it yet: the shop shows
          &ldquo;Price on request&rdquo; until you add it. Add more options on the product&rsquo;s
          page.
        </p>
        <div className={styles.fields3}>
          <TextField label="SKU" name="sku" />
          <TextField label="Price (£)" name="price" inputMode="decimal" />
          <TextField label="Weight (kg)" name="weight" inputMode="decimal" />
        </div>
      </section>

      <section
        id="new-product-sells"
        className={styles.panel}
        aria-labelledby="new-product-sells-title"
      >
        <h2 id="new-product-sells-title">How it sells</h2>
        <div className={styles.fields}>
          <div className={styles.wide}>
            <SelectField
              label="Page type"
              name="pageType"
              defaultValue="1A"
              emptyLabel="Not set up yet"
              options={PAGE_TYPES}
              description="Made to measure takes you to its sizes and price formula next"
            />
          </div>
          <div className={styles.wide}>
            <Checkbox
              name="sellOnline"
              defaultSelected
              description="Off: the page shows the product but it can't go in the basket"
            >
              Sell online
            </Checkbox>
          </div>
        </div>
      </section>
    </StaffForm>
  );
}
