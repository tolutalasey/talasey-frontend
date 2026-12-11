import Image from 'next/image';
import NextLink from 'next/link';
import { columnsFor } from './columns';
import styles from './ProductPage.module.css';

export interface ColourSwatch {
  name: string;
  image: string | null;
  href: string;
  // Not made in the size, or other choice, picked on this page.
  faded: boolean;
}

// The product's colours as photo swatches; each one opens that colour, loaded ahead so the switch
// is instant. A colour that doesn't come in the size picked shows faded.
export function ColourSwitch({
  colours,
  current,
  picked,
}: {
  colours: ColourSwatch[];
  current?: string;
  picked?: string;
}) {
  if (colours.length === 0) return null;
  return (
    <div role="group" aria-labelledby="colour-switch-label" className={styles.switch}>
      <p id="colour-switch-label" className={styles.pickerLabel}>
        Colour: <span className={styles.chosen}>{current ?? 'choose one'}</span>
      </p>
      <ul
        className={styles.switchList}
        {...columnsFor(
          colours.map((colour) => colour.name),
          '4.25rem',
        )}
      >
        {colours.map((colour) => (
          <li key={colour.name}>
            <NextLink
              href={colour.href}
              prefetch
              scroll={false}
              aria-current={colour.name === current ? 'true' : undefined}
              className={
                colour.faded ? `${styles.switchItem} ${styles.unavailable}` : styles.switchItem
              }
            >
              <span className={styles.switchPhoto}>
                {colour.image && <Image src={colour.image} alt="" width={56} height={56} />}
              </span>
              <span className={styles.switchName}>
                {colour.name}
                {colour.faded && (
                  <span className={styles.switchNote}>
                    Not available in {picked || 'this size'}
                  </span>
                )}
              </span>
            </NextLink>
          </li>
        ))}
      </ul>
    </div>
  );
}
