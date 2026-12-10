import { Checkbox } from '@/ui/Checkbox/Checkbox';
import { SelectField } from '@/ui/SelectField/SelectField';
import { Table } from '@/ui/Table/Table';
import { TextAreaField } from '@/ui/TextAreaField/TextAreaField';
import { TextField } from '@/ui/TextField/TextField';
import NextLink from 'next/link';
import { RulerIcon } from '@/ui/icons';
import { thicknessText } from '@/features/product/client';
import {
  ExternalIcon,
  HistoryIcon,
  money,
  poundsText,
  SaveBar,
  SaveButton,
  StaffForm,
  TypeToConfirm,
  staffStyles as styles,
  type FormAction,
} from '@/features/staff';
import { deleteProduct, saveProduct } from '../actions';
import { NEW_OPTION_ROWS, photoShowsChoices, photoShowsValues } from '../product-form';
import {
  OFFLINE_ACTIONS,
  PAGE_TYPES,
  pageTypeName,
  STOCK_MODES,
  type AdminProduct,
  type Category,
  type ColourSet,
} from '../types';
import type { ReactNode } from 'react';
import { ProductForm } from './ProductForm';
import { ColourSwatches } from './ColourSwatches';
import { ProductPhotos } from './ProductPhotos';
import { ProductReadiness, type ActivityLine } from './ProductReadiness';
import { VisibilitySwitch } from './VisibilitySwitch';
import { questionLabels } from '../bespoke-form';
import { categoryTree } from '../categories';

interface Props {
  product: AdminProduct;
  categories: Category[];
  colourSets: ColourSet[];
  // The product page's own words and links, drawn inside the same form and saved with it.
  action?: FormAction;
  pageSections?: ReactNode;
  sellingFields?: ReactNode;
  asideSections?: ReactNode;
  // Off when the page's own header carries the save button.
  saveBar?: boolean;
  activity?: ActivityLine[];
}

const FORM = 'product-form';

// Everything staff change day to day on one page. Fields left blank mean "not set".
// A product without a Colour option of its own, such as a made-to-measure planter, can tag photos
// with the colours of its colour set.
const setColoursAsOption = (product: AdminProduct, colourSets: ColourSet[]) => {
  if (product.options.some((option) => option.title === 'Colour')) return [];
  const set = colourSets.find((each) => each.id === product.colourSetId);
  return set ? [{ title: 'Colour', values: set.colours.map((colour) => colour.name) }] : [];
};

export function ProductEditor({
  product,
  categories,
  colourSets,
  action = saveProduct,
  pageSections,
  sellingFields,
  asideSections,
  saveBar = true,
  activity = [],
}: Props) {
  const optionNames = product.options.map((option) => option.title);
  const colourOptionNames =
    product.pageType === '2' ? questionLabels(product.bespoke) : optionNames;
  const showsChoices = photoShowsChoices([
    ...product.options,
    ...setColoursAsOption(product, colourSets),
  ]);
  const prices = product.variants
    .map((variant) => variant.pricePence)
    .filter((price): price is number => price !== null);
  const stock = product.variants.reduce((sum, variant) => sum + variant.stockQuantity, 0);

  return (
    <div className={styles.editor}>
      <ProductForm id={FORM} action={action} className={styles.editorMain}>
        <input type="hidden" name="id" value={product.id} />

        {product.problems.length > 0 && (
          <section className={styles.problem} aria-labelledby="checks">
            <div>
              <h2 id="checks">SKU checks</h2>
              <ul>
                {product.problems.map((problem) => (
                  <li key={problem}>{problem}</li>
                ))}
              </ul>
            </div>
          </section>
        )}

        <ProductPhotos
          images={product.images}
          showsChoices={showsChoices}
          showsValues={photoShowsValues}
        />

        <ColourSwatches options={product.options} />

        <section className={styles.panel} aria-labelledby="details" data-tab="details">
          <h2 id="details">Details</h2>
          <p>The name and words shoppers see on the product page.</p>
          <div className={styles.fields}>
            <div data-field="title" data-kind="text" data-label="Name">
              <TextField label="Name" name="title" defaultValue={product.title} isRequired />
            </div>
            <TextField label="Brand" name="brand" defaultValue={product.brand ?? ''} />
            <TextField
              label="Web address"
              name="handle"
              defaultValue={product.handle}
              description={`Shown at /products/${product.handle}/. Changing it changes the link.`}
            />
            <SelectField
              label="Category"
              name="categoryId"
              defaultValue={product.categoryId ?? ''}
              emptyLabel="No category"
              description="Range pages list products by category. Add or rename them under Categories."
              options={categoryTree(categories).map(({ category, depth }) => ({
                value: category.id,
                label: `${'— '.repeat(depth)}${category.name}`,
              }))}
            />
            <div
              className={styles.wide}
              data-field="subtitle"
              data-kind="text"
              data-label="Short description"
            >
              <TextField
                label="Short description"
                name="subtitle"
                defaultValue={product.subtitle ?? ''}
              />
            </div>
            <div
              className={styles.wide}
              data-field="description"
              data-kind="textarea"
              data-label="Description"
            >
              <TextAreaField
                label="Description"
                name="description"
                defaultValue={product.description ?? ''}
                rows={6}
              />
            </div>
          </div>
        </section>

        <section className={styles.panel} aria-labelledby="prices" data-tab="prices">
          <h2 id="prices">Prices and stock</h2>
          <p>Prices include VAT. Leave a price empty if the option isn&rsquo;t for sale yet.</p>
          <TextField
            label="Choices shoppers make"
            name="optionNames"
            defaultValue={optionNames.join(', ')}
            description="Separate them with commas, like Size, Colour. Each becomes a column below."
          />
          <Table caption="Options">
            <thead>
              <tr>
                <th scope="col">Option</th>
                {optionNames.map((name) => (
                  <th key={name} scope="col">
                    {name}
                  </th>
                ))}
                <th scope="col">SKU</th>
                <th scope="col">Price (£)</th>
                <th scope="col">Was (£), for clearance</th>
                <th scope="col">In stock</th>
                <th scope="col">Weight (kg)</th>
                <th scope="col">m² each (pack, board, tub)</th>
                <th scope="col">Pieces per pack</th>
                <th scope="col">Thickness (mm)</th>
                <th scope="col">Remove</th>
              </tr>
            </thead>
            <tbody>
              {product.variants.map((variant, index) => (
                <OptionRow
                  key={variant.id}
                  prefix={`variant.${index}`}
                  optionNames={optionNames}
                  variant={variant}
                />
              ))}
              {Array.from({ length: NEW_OPTION_ROWS }, (_, index) => (
                <OptionRow
                  key={`new-${index}`}
                  prefix={`newVariant.${index}`}
                  optionNames={optionNames}
                />
              ))}
            </tbody>
          </Table>
          <p className={`${styles.muted} ${styles.small}`}>
            Fill in a blank row to add an option. Left blank, the option name is made from its
            choices, like 600 x 600 mm / Dove.
          </p>
          {product.variants.length > 0 && (
            <details
              className={styles.packContents}
              open={product.variants.some((variant) => variant.packContents)}
            >
              <summary>What comes in each pack (project packs)</summary>
              <p className={`${styles.muted} ${styles.small}`}>
                For a pack made of several pieces, list what is in it, one item per line, like 4 x
                600 x 600 mm slabs. Shoppers see it under the price. Leave empty for anything else.
              </p>
              {product.variants.map((variant, index) => (
                <TextAreaField
                  key={variant.id}
                  label={variant.title}
                  name={`variant.${index}.packContents`}
                  defaultValue={variant.packContents ?? ''}
                  rows={3}
                />
              ))}
            </details>
          )}
          <hr className={styles.divider} />
          <div className={styles.fields}>
            <div className={styles.wide}>
              <SelectField
                label="Stock"
                name="stockMode"
                defaultValue={product.stockMode}
                options={STOCK_MODES}
              />
            </div>
            <TextField
              label="Lead time from (days)"
              name="leadTimeMinDays"
              defaultValue={product.leadTimeMinDays?.toString() ?? ''}
              inputMode="numeric"
            />
            <TextField
              label="Lead time to (days)"
              name="leadTimeMaxDays"
              defaultValue={product.leadTimeMaxDays?.toString() ?? ''}
              inputMode="numeric"
            />
          </div>
        </section>

        <section className={styles.panel} aria-labelledby="page" data-tab="selling">
          <h2 id="page">How it sells</h2>
          <p>
            The kind of product page, whether it's sold online, and whether shoppers pick a colour.
          </p>
          <div className={styles.fields}>
            <div className={styles.wide}>
              <SelectField
                label="Page type"
                name="pageType"
                defaultValue={product.pageType ?? ''}
                emptyLabel="Not set up yet"
                options={PAGE_TYPES}
              />
            </div>
            <div className={styles.wide}>
              <Checkbox
                name="sellOnline"
                defaultSelected={product.sellOnline}
                description="Off: the page shows the product but it can't go in the basket"
              >
                Sell online
              </Checkbox>
            </div>
            <div className={styles.wide}>
              <TextField
                label="Position in listings"
                name="position"
                defaultValue={product.position.toString()}
                inputMode="numeric"
                description="1 shows first in its listings, then 2 and so on. Leave at 0 to follow the rest in name order"
              />
            </div>
            <div className={styles.wide}>
              <SelectField
                label="When it isn't sold online, the page offers"
                name="offlineAction"
                defaultValue={product.offlineAction}
                options={OFFLINE_ACTIONS}
              />
            </div>
            <div className={styles.wide}>
              <SelectField
                label="Colour set (Colour choice, 1B)"
                name="colourSetId"
                defaultValue={product.colourSetId ?? ''}
                emptyLabel="No colour choice"
                options={colourSets.map((set) => ({ value: set.id, label: set.name }))}
              />
            </div>
            <SelectField
              label="Show the colours when"
              name="colourOption"
              defaultValue={product.colourOption ?? ''}
              emptyLabel="Always"
              options={colourOptionNames}
            />
            <TextField
              label="is"
              name="colourOptionValue"
              defaultValue={product.colourOptionValue ?? ''}
              description="Like Powder coated"
            />
            <div className={styles.wide}>
              <Checkbox name="colourRequired" defaultSelected={product.colourRequired}>
                Shoppers must choose a colour
              </Checkbox>
            </div>
          </div>
          {sellingFields}
        </section>

        {pageSections}

        {saveBar && (
          <SaveBar>
            <NextLink
              href={`/products/${product.handle}/`}
              className={styles.secondaryLink}
              target="_blank"
            >
              View on the shop
              <ExternalIcon />
            </NextLink>
            <SaveButton form={FORM} label="Save product" editsExisting />
          </SaveBar>
        )}
      </ProductForm>

      <aside className={styles.aside} aria-label="About this product">
        <ProductReadiness
          form={FORM}
          photos={product.images.length}
          activity={activity}
          logHref={`/admin/log/?subject=product&subjectId=${product.id}`}
        />

        <section className={styles.panel} data-tab="selling">
          <h2 className={styles.asideTitle}>Visibility</h2>
          <VisibilitySwitch form={FORM} defaultChecked={product.published} />
        </section>

        <section className={styles.panel} data-tab="details">
          <h2 className={styles.asideTitle}>At a glance</h2>
          <dl className={styles.facts}>
            <div>
              <dt>Options</dt>
              <dd>{product.variants.length}</dd>
            </div>
            <div>
              <dt>Price</dt>
              <dd>
                {prices.length === 0
                  ? 'Not priced'
                  : Math.min(...prices) === Math.max(...prices)
                    ? money(Math.min(...prices))
                    : `${money(Math.min(...prices))} to ${money(Math.max(...prices))}`}
              </dd>
            </div>
            <div>
              <dt>In stock</dt>
              <dd>{stock}</dd>
            </div>
            <div>
              <dt>Photos</dt>
              <dd>{product.images.length}</dd>
            </div>
            <div>
              <dt>Page type</dt>
              <dd>{pageTypeName(product.pageType)}</dd>
            </div>
          </dl>
        </section>

        {asideSections}

        <section className={styles.panel} data-tab="details">
          <h2 className={styles.asideTitle}>More</h2>
          <ul className={styles.linkList}>
            {product.pageType === '2' && (
              <li>
                <NextLink href={`/admin/products/${product.id}/pricing/`}>
                  <RulerIcon />
                  Made-to-measure pricing
                </NextLink>
              </li>
            )}
            <li>
              <NextLink href={`/admin/log/?subject=product&subjectId=${product.id}`}>
                <HistoryIcon />
                History of changes
              </NextLink>
            </li>
            <li>
              <NextLink href={`/products/${product.handle}/`} target="_blank">
                <ExternalIcon />
                Open on the shop
              </NextLink>
            </li>
          </ul>
        </section>

        <div className={`${styles.panel} ${styles.danger}`} data-tab="details">
          <StaffForm id="delete-product" action={deleteProduct}>
            <h2 className={styles.asideTitle}>Delete</h2>
            <input type="hidden" name="id" value={product.id} />
            <div className={styles.stack}>
              <p className={`${styles.muted} ${styles.small}`}>
                Removes it from the shop and from this list. You can bring it back from the change
                log.
              </p>
              <TypeToConfirm name={product.title} label="Delete product" />
            </div>
          </StaffForm>
        </div>
      </aside>
    </div>
  );
}

type Variant = AdminProduct['variants'][number];

interface OptionRowProps {
  prefix: string;
  optionNames: string[];
  variant?: Variant;
}

function OptionRow({ prefix, optionNames, variant }: OptionRowProps) {
  const name = variant?.title || 'the new option';
  const cell = (
    field: string,
    label: string,
    value: string,
    inputMode?: 'decimal' | 'numeric' | 'text',
  ) => (
    <td>
      <input
        className={styles.cellInput}
        data-size={inputMode ? undefined : 'wide'}
        name={`${prefix}.${field}`}
        defaultValue={value}
        inputMode={inputMode}
        aria-label={label}
      />
    </td>
  );
  return (
    <tr>
      <th scope="row">
        <input
          className={styles.cellInput}
          name={`${prefix}.title`}
          defaultValue={variant?.title ?? ''}
          placeholder={variant ? undefined : 'New option'}
          data-size="wide"
          aria-label="Option name"
        />
      </th>
      {optionNames.map((option) =>
        cell(`option.${option}`, `${option} for ${name}`, variant?.options[option] ?? ''),
      )}
      {cell('sku', `SKU for ${name}`, variant?.sku ?? '')}
      {cell(
        'price',
        `Price for ${name} in pounds`,
        variant ? poundsText(variant.pricePence) : '',
        'decimal',
      )}
      {cell(
        'wasPrice',
        `Price before clearance for ${name} in pounds`,
        variant ? poundsText(variant.wasPricePence) : '',
        'decimal',
      )}
      {cell('stock', `Stock for ${name}`, variant ? String(variant.stockQuantity) : '', 'numeric')}
      {cell(
        'weight',
        `Weight of ${name} in kilograms`,
        variant?.weightKg?.toString() ?? '',
        'decimal',
      )}
      {cell(
        'coverage',
        `Square metres covered by one ${name}`,
        variant?.coverageM2?.toString() ?? '',
        'decimal',
      )}
      {cell(
        'piecesPerPack',
        `Pieces in one pack of ${name}`,
        variant?.piecesPerPack?.toString() ?? '',
        'numeric',
      )}
      {cell(
        'thickness',
        `Thickness of ${name} in millimetres, or a range like 8-12`,
        thicknessText(variant, '-'),
        'text',
      )}
      <td>
        {variant && (
          <input
            type="checkbox"
            name={`${prefix}.remove`}
            aria-label={`Remove ${name} when I save`}
          />
        )}
      </td>
    </tr>
  );
}
