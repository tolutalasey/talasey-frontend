import { SelectField } from '@/ui/SelectField/SelectField';
import { TextAreaField } from '@/ui/TextAreaField/TextAreaField';
import { TextField } from '@/ui/TextField/TextField';
import { FilePicker, staffStyles as styles } from '@/features/staff/client';
import { FormCheckbox } from './FormCheckbox';
import { ItemsOutline } from './ItemsOutline';
import {
  EXTRA_PICKS,
  EXTRA_ROWS,
  fieldPath,
  type Data,
  type Field,
  type ProductChoice,
} from '../fields';

interface Props {
  fields: Field[];
  data: Data;
  prefix?: string;
  // The shop's products, for "products" fields. Without them those fields take web addresses.
  products?: ProductChoice[];
}

const asText = (value: unknown) =>
  typeof value === 'string' || typeof value === 'number' ? String(value) : '';
const asList = (value: unknown) => (Array.isArray(value) ? value.join('\n') : '');
const asData = (value: unknown): Data =>
  value && typeof value === 'object' ? (value as Data) : {};

// A long form split by its section headings: the fields of each section, with its name.
function sectionsOf(fields: Field[]) {
  const groups: { name: string; fields: Field[] }[] = [];
  for (const field of fields) {
    if (field.kind === 'section' || groups.length === 0) {
      groups.push({ name: field.kind === 'section' ? field.label : 'General', fields: [] });
    }
    groups[groups.length - 1]?.fields.push(field);
  }
  return groups;
}

// Draws the editing form from the content type's field descriptions. A form with section
// headings is drawn one block per section, so the editor can show one section at a time.
export function ContentFields({ fields, data, prefix = 'data', products }: Props) {
  if (prefix === 'data' && fields.some((field) => field.kind === 'section')) {
    return (
      <div className={styles.stack}>
        {sectionsOf(fields).map((section, index) => (
          <div
            key={section.name}
            data-section-group={index}
            data-section-name={section.name}
            className={styles.stack}
          >
            <FieldList fields={section.fields} data={data} prefix={prefix} products={products} />
          </div>
        ))}
      </div>
    );
  }
  return <FieldList fields={fields} data={data} prefix={prefix} products={products} />;
}

function FieldList({ fields, data, prefix = 'data', products }: Props) {
  return (
    <div className={styles.stack}>
      {fields.map((field) => (
        <div
          key={field.name}
          data-field={fieldPath(prefix, field.name)}
          data-kind={field.kind}
          data-label={field.label}
        >
          <FieldInput
            field={field}
            value={data[field.name]}
            path={fieldPath(prefix, field.name)}
            products={products}
          />
        </div>
      ))}
    </div>
  );
}

interface FieldInputProps {
  field: Field;
  value: unknown;
  path: string;
  products?: ProductChoice[];
}

function FieldInput({ field, value, path, products }: FieldInputProps) {
  switch (field.kind) {
    case 'section':
      return (
        <div className={styles.formSection}>
          <h3>{field.label}</h3>
          {field.help && <p className={styles.muted}>{field.help}</p>}
        </div>
      );
    case 'products':
      return products ? (
        <ProductPicks
          label={field.label}
          help={field.help}
          path={path}
          value={value}
          products={products}
        />
      ) : (
        <TextAreaField
          label={field.label}
          name={path}
          rows={4}
          defaultValue={asList(value)}
          description={field.help ?? 'Product web addresses, one per line'}
        />
      );
    case 'text':
      return (
        <TextField
          label={field.label}
          name={path}
          defaultValue={asText(value)}
          description={field.help}
        />
      );
    case 'date':
      return (
        <TextField
          label={field.label}
          name={path}
          type="date"
          defaultValue={asText(value)}
          description={field.help}
        />
      );
    case 'textarea':
      return (
        <TextAreaField
          label={field.label}
          name={path}
          defaultValue={asText(value)}
          description={field.help}
        />
      );
    case 'list':
      return (
        <TextAreaField
          label={field.label}
          name={path}
          rows={4}
          defaultValue={asList(value)}
          description={field.help ?? 'One per line'}
        />
      );
    case 'boolean':
      return (
        <FormCheckbox name={path} defaultSelected={value === true} description={field.help}>
          {field.label}
        </FormCheckbox>
      );
    case 'select':
      return (
        <SelectField
          label={field.label}
          name={path}
          options={field.options}
          defaultValue={asText(value)}
          emptyLabel="Choose one"
          description={field.help}
        />
      );
    case 'group':
      return (
        <fieldset className={styles.fieldSet}>
          <legend>{field.label}</legend>
          {field.help && <p className={styles.muted}>{field.help}</p>}
          <ContentFields
            fields={field.fields}
            data={asData(value)}
            prefix={path}
            products={products}
          />
        </fieldset>
      );
    case 'items': {
      if (field.fields.some((child) => child.kind === 'items')) {
        return <ItemsOutline field={field} value={value} path={path} products={products} />;
      }
      const rows = Array.isArray(value) ? (value as Data[]) : [];
      return (
        <fieldset className={styles.fieldSet}>
          <legend>{field.label}</legend>
          {field.help && <p className={styles.muted}>{field.help}</p>}
          {[...rows, ...Array.from({ length: EXTRA_ROWS }, () => ({}))].map((row, index) => (
            <fieldset
              key={index}
              className={styles.itemSet}
              data-row=""
              data-extra={index < rows.length ? undefined : ''}
            >
              <legend>
                {index < rows.length ? `${index + 1}` : 'Add another (leave empty to skip)'}
              </legend>
              <input type="hidden" name={`${path}.${index}.__row`} value="" />
              <ContentFields
                fields={field.fields}
                data={row}
                prefix={`${path}.${index}`}
                products={products}
              />
            </fieldset>
          ))}
          <p className={styles.muted}>To remove one, empty its fields and save.</p>
        </fieldset>
      );
    }
    case 'file': {
      const address = asText(value);
      return (
        <fieldset className={styles.fieldSet}>
          <legend>{field.label}</legend>
          {address && (
            <p>
              <a href={address} target="_blank" rel="noreferrer">
                Open the current file
              </a>
            </p>
          )}
          <input type="hidden" name={path} value={address} />
          <FilePicker
            name={`${path}.file`}
            kind="pdf"
            sendTo="pdf"
            maxMegabytes={50}
            label={address ? 'Replace the PDF' : 'Choose a PDF'}
          />
          {field.help && <p className={styles.muted}>{field.help}</p>}
        </fieldset>
      );
    }
    case 'image': {
      const photo = asData(value);
      return (
        <fieldset className={styles.fieldSet}>
          <legend>{field.label}</legend>
          {typeof photo.src === 'string' && (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element -- staff preview, never on the shop */}
              <img src={photo.src} alt="" className={styles.photoPreview} />
              <input type="hidden" name={`${path}.src`} value={photo.src} />
              <input type="hidden" name={`${path}.width`} value={asText(photo.width)} />
              <input type="hidden" name={`${path}.height`} value={asText(photo.height)} />
            </>
          )}
          <FilePicker
            name={`${path}.file`}
            kind="photo"
            sendTo="photo"
            maxMegabytes={80}
            label={photo.src ? 'Replace the photo' : 'Choose a photo'}
            hint="Made smaller for the web when you save."
          />
          <TextField
            label="Description"
            name={`${path}.alt`}
            defaultValue={asText(photo.alt)}
            description="What it shows, for people who can't see it"
          />
          {typeof photo.src === 'string' && (
            <label className={styles.removePhoto}>
              <input type="checkbox" name={`${path}.remove`} /> Remove this photo when I save
            </label>
          )}
        </fieldset>
      );
    }
  }
}

interface ProductPicksProps {
  label: string;
  help?: string;
  path: string;
  value: unknown;
  products: ProductChoice[];
}

function ProductPicks({ label, help, path, value, products }: ProductPicksProps) {
  const chosen = Array.isArray(value) ? value.map(asText).filter(Boolean) : [];
  const known = new Set(products.map((product) => product.handle));
  const options = [
    ...chosen
      .filter((handle) => !known.has(handle))
      .map((handle) => ({ value: handle, label: `${handle} (not in the shop)` })),
    ...products.map((product) => ({ value: product.handle, label: product.title })),
  ];
  return (
    <fieldset className={styles.fieldSet}>
      <legend>{label}</legend>
      {help && <p className={styles.muted}>{help}</p>}
      {[...chosen, ...Array.from({ length: EXTRA_PICKS }, () => '')].map((handle, index) => (
        <SelectField
          key={`${index}-${handle}`}
          label={index < chosen.length ? `${index + 1}` : 'Add a product'}
          name={path}
          options={options}
          defaultValue={handle}
          emptyLabel="None"
        />
      ))}
      <p className={styles.muted}>To remove one, set it to None and save.</p>
    </fieldset>
  );
}
