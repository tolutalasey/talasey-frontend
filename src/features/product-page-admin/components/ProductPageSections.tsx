import { ContentFields, type Data, type Field } from '@/features/content-editor';
import { staffStyles as styles } from '@/features/staff';
import { SelectField } from '@/ui/SelectField/SelectField';
import { TextField } from '@/ui/TextField/TextField';
import { WORDS_PREFIX, type PickableProduct, type ProductPageExtras } from '../types';

const WORDS = ['features', 'warranty', 'installation', 'care', 'colours', 'faqs'];
const SELLING = ['soldAs', 'suits'];
const BLANK_PICKS = 3;

// Shoppers only see products they can buy, so the list says which ones won't show yet.
const GAP_LABEL = {
  hidden: "hidden from the shop, won't show",
  unpriced: "no price yet, won't show",
} as const;

const pick = (fields: Field[], names: string[]) =>
  names.flatMap((name) => fields.find((field) => field.name === name) ?? []);

interface Props {
  page: ProductPageExtras;
}

// The hidden values the save needs to know what was there before.
export function ProductPageState({ page }: Props) {
  return (
    <>
      {page.extrasId && <input type="hidden" name="extrasId" value={page.extrasId} />}
      {page.needsSaving && <input type="hidden" name="extrasNeeded" value="on" />}
      {page.featured && <input type="hidden" name="featuredWas" value="on" />}
    </>
  );
}

export function ProductSellingFields({ page }: Props) {
  return (
    <div className={styles.stack}>
      <ContentFields fields={pick(page.fields, SELLING)} data={page.words} prefix={WORDS_PREFIX} />
    </div>
  );
}

export function ProductPageSections({ page }: Props) {
  return (
    <>
      <ProductPageState page={page} />
      <section className={styles.panel} aria-labelledby="words" data-tab="words">
        <h2 id="words">Page words</h2>
        <p>Features, warranty, fitting, care and questions shown on the product page.</p>
        <ContentFields fields={pick(page.fields, WORDS)} data={page.words} prefix={WORDS_PREFIX} />
      </section>

      <section className={styles.panel} aria-labelledby="also-need" data-tab="words">
        <h2 id="also-need">You may also need</h2>
        <p>
          Products that go with this one, each with its own add button on the page. Say why it is
          needed, like &ldquo;Jointing for the gaps between slabs&rdquo;. Only products shoppers can
          buy online show, so the list marks the ones that won&rsquo;t show yet.
        </p>
        <CompanionRows words={page.words} products={page.products} />
      </section>

      <section className={styles.panel} aria-labelledby="documents" data-tab="words">
        <h2 id="documents">Documents</h2>
        <p>Spec sheets, fitting guides and certificates shoppers can download.</p>
        <ContentFields
          fields={pick(page.fields, ['documents'])}
          data={page.words}
          prefix={WORDS_PREFIX}
        />
      </section>
    </>
  );
}

function CompanionRows({ words, products }: { words: Data; products: PickableProduct[] }) {
  const saved = Array.isArray(words.completeTheJob)
    ? (words.completeTheJob as { handle?: string; reason?: string }[])
    : [];
  const rows = [...saved, ...Array.from({ length: BLANK_PICKS }, () => ({}))];
  const options = products.map((product) => ({
    value: product.handle,
    label: product.gap ? `${product.title} (${GAP_LABEL[product.gap]})` : product.title,
  }));
  const missing = saved.filter((row) => !products.some((product) => product.handle === row.handle));

  return (
    <div className={styles.stack}>
      {rows.map((row: { handle?: string; reason?: string }, index) => {
        const path = `${WORDS_PREFIX}.completeTheJob.${index}`;
        return (
          <div key={path} className={styles.fields}>
            <input type="hidden" name={`${path}.__row`} value="1" />
            <SelectField
              label={`Product ${index + 1}`}
              name={`${path}.handle`}
              defaultValue={row.handle ?? ''}
              emptyLabel="None"
              options={[
                ...missing
                  .filter((other) => other.handle === row.handle)
                  .map((other) => ({
                    value: other.handle ?? '',
                    label: `${other.handle} (not in the shop)`,
                  })),
                ...options,
              ]}
            />
            <TextField
              label="Why it is needed"
              name={`${path}.reason`}
              defaultValue={row.reason ?? ''}
            />
          </div>
        );
      })}
    </div>
  );
}
