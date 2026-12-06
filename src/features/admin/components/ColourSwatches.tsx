import { FilePicker, staffStyles as styles } from '@/features/staff';
import { swatchOptions } from '../product-form';
import own from './ColourSwatches.module.css';

interface Option {
  title: string;
  values: string[];
  swatches?: Record<string, string>;
}

// A small picture for each colour (or finish) a product comes in. Shoppers see it on the
// button for that colour; photos tagged with the colour change when they pick it.
export function ColourSwatches({ options }: { options: Option[] }) {
  const shown = swatchOptions(options);
  if (shown.length === 0) return null;
  return (
    <section className={styles.panel} aria-labelledby="swatches" data-tab="details">
      <h2 id="swatches">Colour swatches</h2>
      <p className={own.intro}>
        A small picture for each choice, shown on its button on the product page. To change the main
        photo when a shopper picks one, set that photo's &ldquo;Shows&rdquo; in Photos.
      </p>
      {shown.map(({ option, index }) => (
        <fieldset key={option.title} className={own.group}>
          <legend>{option.title}</legend>
          <ul className={own.list}>
            {option.values.map((value, valueIndex) => {
              const field = `swatch.${index}.${valueIndex}`;
              const current = option.swatches?.[value];
              return (
                <li key={value} className={own.item}>
                  <span className={own.name}>{value}</span>
                  <input type="hidden" name={`${field}.value`} value={value} />
                  {current && <input type="hidden" name={`${field}.current`} value={current} />}
                  {current && (
                    <span className={own.current}>
                      {/* eslint-disable-next-line @next/next/no-img-element -- staff thumbnail, never on the shop */}
                      <img src={current} alt="" className={own.picture} />
                      <label className={own.remove}>
                        <input type="checkbox" name={`${field}.remove`} />
                        Remove
                      </label>
                    </span>
                  )}
                  <FilePicker
                    name={`${field}.file`}
                    kind="photo"
                    label={current ? 'Replace swatch' : 'Add a swatch'}
                    maxMegabytes={80}
                    sendTo="photo"
                    hint="A close-up of the colour. Shown small and round."
                  />
                </li>
              );
            })}
          </ul>
        </fieldset>
      ))}
    </section>
  );
}
