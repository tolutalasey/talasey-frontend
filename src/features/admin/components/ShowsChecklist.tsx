'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { ChevronIcon } from '@/ui/icons';
import styles from './ShowsChecklist.module.css';

interface Props {
  name: string;
  choices: { value: string; label: string }[];
  defaultValues?: string[];
}

// What a photo shows, as a dropdown with a tick box in front of each option, so one photo can
// show several, such as White and Grey. Nothing ticked suits every option.
export function ShowsChecklist({ name, choices, defaultValues = [] }: Props) {
  const id = useId();
  const box = useRef<HTMLDetailsElement>(null);
  const [ticked, setTicked] = useState(() => new Set(defaultValues));

  useEffect(() => {
    const closeOutside = (event: PointerEvent) => {
      const element = box.current;
      if (element?.open && !element.contains(event.target as Node)) element.open = false;
    };
    document.addEventListener('pointerdown', closeOutside);
    return () => document.removeEventListener('pointerdown', closeOutside);
  }, []);

  const toggle = (value: string, on: boolean) =>
    setTicked((now) => {
      const next = new Set(now);
      if (on) next.add(value);
      else next.delete(value);
      return next;
    });

  const shown = choices.filter((choice) => ticked.has(choice.value)).map((choice) => choice.label);

  return (
    <div className={styles.field}>
      <span className={styles.label} id={`${id}-label`}>
        Shows
      </span>
      <details ref={box} className={styles.dropdown}>
        <summary className={styles.summary} aria-labelledby={`${id}-label ${id}-value`}>
          <span id={`${id}-value`} className={styles.value}>
            {shown.length > 0 ? shown.join(', ') : 'Every option'}
          </span>
          <ChevronIcon width={14} height={14} aria-hidden="true" />
        </summary>
        <fieldset className={styles.list}>
          <legend className={styles.hidden}>What this photo shows</legend>
          {choices.map((choice) => (
            <label key={choice.value} className={styles.choice}>
              <input
                type="checkbox"
                name={name}
                value={choice.value}
                defaultChecked={defaultValues.includes(choice.value)}
                onChange={(event) => toggle(choice.value, event.currentTarget.checked)}
              />
              {choice.label}
            </label>
          ))}
        </fieldset>
      </details>
    </div>
  );
}
