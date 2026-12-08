import styles from './ColourSwatches.module.css';

export interface ColourOption {
  id: string;
  name: string;
  hex: string;
}

export interface ColourChoiceProps {
  label: string;
  required: boolean;
  options: ColourOption[];
  selected: string | null;
}

interface Props extends ColourChoiceProps {
  error?: string;
  // Given when the swatches belong to a form held in state rather than posted as a form.
  onPick?: (id: string) => void;
}

// Swatches are plain radio buttons, so the colour can be chosen without JavaScript.
export function ColourSwatches({ label, required, options, selected, error, onPick }: Props) {
  const errorId = 'colour-error';
  return (
    <fieldset className={styles.colours} aria-describedby={error ? errorId : undefined}>
      <legend>
        {label.charAt(0).toUpperCase() + label.slice(1)}
        {required && <span className={styles.required}> (required)</span>}
      </legend>
      <input type="hidden" name="colourRequired" value={String(required)} />
      <input type="hidden" name="colourLabel" value={label.toLowerCase()} />
      {error && (
        <p id={errorId} className={styles.error}>
          {error}
        </p>
      )}
      <div className={styles.swatches}>
        {options.map((colour) => (
          <label key={colour.id} className={styles.swatch}>
            <input
              type="radio"
              name="colourId"
              value={colour.id}
              {...(onPick
                ? { checked: colour.id === selected, onChange: () => onPick(colour.id) }
                : { defaultChecked: colour.id === selected })}
              required={required}
            />
            <span className={styles.chip} style={{ backgroundColor: colour.hex }} aria-hidden />
            <span>{colour.name}</span>
            <input type="hidden" name={`colourName:${colour.id}`} value={colour.name} />
          </label>
        ))}
      </div>
    </fieldset>
  );
}
