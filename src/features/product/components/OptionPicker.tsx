import Image from 'next/image';
import NextLink from 'next/link';
import { VisuallyHidden } from '@/ui/VisuallyHidden/VisuallyHidden';
import type { OptionChoice, OptionGroup } from '../selection';
import { columnsFor } from './columns';
import styles from './ProductPage.module.css';

interface Props {
  groups: OptionGroup[];
  path: string;
  // A colour with a page of its own links to that page.
  colourPaths?: Record<string, string>;
}

function hrefFor(path: string, params: Record<string, string>, colourPath?: string) {
  if (!colourPath) return `${path}?${new URLSearchParams(params)}`;
  const { colour: _colour, ...rest } = params;
  const query = new URLSearchParams(rest).toString();
  return query ? `${colourPath}?${query}` : colourPath;
}

// A value the chosen colour doesn't come in opens the colour that does.
const colourPathFor = (
  group: OptionGroup,
  choice: OptionChoice,
  colourPaths?: Record<string, string>,
) => colourPaths?.[group.title === 'Colour' ? choice.value : (choice.colour ?? '')];

// Each option value is a link to the page with that option chosen, so choosing works without
// JavaScript and every combination has its own (noindex) URL.
export function OptionPicker({ groups, path, colourPaths }: Props) {
  return (
    <div className={styles.pickers}>
      {groups.map((group) => (
        <div key={group.title} role="group" aria-labelledby={`option-${group.title}`}>
          <p id={`option-${group.title}`} className={styles.pickerLabel}>
            {group.title}: <span className={styles.chosen}>{group.current ?? 'choose one'}</span>
          </p>
          <ul
            className={styles.choices}
            {...columnsFor(
              group.choices.map((choice) => choice.value),
              group.choices.some((choice) => choice.swatch) ? '4.5rem' : '2rem',
            )}
          >
            {group.choices.map((choice) => (
              <li key={choice.value}>
                <NextLink
                  href={hrefFor(path, choice.params, colourPathFor(group, choice, colourPaths))}
                  prefetch
                  replace
                  scroll={false}
                  aria-current={choice.current ? 'true' : undefined}
                  className={
                    choice.available && !choice.colour
                      ? styles.choice
                      : `${styles.choice} ${styles.unavailable}`
                  }
                >
                  {choice.swatch && (
                    <Image
                      src={choice.swatch}
                      alt=""
                      width={32}
                      height={32}
                      sizes="32px"
                      className={styles.swatchPicture}
                    />
                  )}
                  {choice.value}
                  {choice.colour && <VisuallyHidden>, comes in {choice.colour}</VisuallyHidden>}
                </NextLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
