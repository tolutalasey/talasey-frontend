'use client';

import { useContext, useId } from 'react';
import { FormValidationContext } from 'react-aria-components';
import styles from '../field.module.css';

export interface SelectFieldProps {
  label: string;
  name: string;
  options: readonly (string | { value: string; label: string })[];
  defaultValue?: string;
  description?: string;
  // Adds an empty first choice, for values that can be left unset.
  emptyLabel?: string;
  isRequired?: boolean;
}

// A native select: it works without JavaScript and every screen reader knows it.
export function SelectField({
  label,
  name,
  options,
  defaultValue,
  description,
  emptyLabel,
  isRequired,
}: SelectFieldProps) {
  const id = useId();
  const problem = [useContext(FormValidationContext)[name] ?? []].flat()[0];
  return (
    <div className={styles.field} data-required={isRequired || undefined}>
      <label className={styles.label} htmlFor={id}>
        {label}
      </label>
      {description && (
        <span id={`${id}-description`} className={styles.description}>
          {description}
        </span>
      )}
      <select
        id={id}
        name={name}
        defaultValue={defaultValue ?? ''}
        className={styles.input}
        required={isRequired}
        aria-invalid={problem ? true : undefined}
        data-invalid={problem ? '' : undefined}
        aria-describedby={
          [description && `${id}-description`, problem && `${id}-problem`]
            .filter(Boolean)
            .join(' ') || undefined
        }
      >
        {emptyLabel !== undefined && <option value="">{emptyLabel}</option>}
        {options.map((option) => {
          const { value, label: text } =
            typeof option === 'string' ? { value: option, label: option } : option;
          return (
            <option key={value} value={value}>
              {text}
            </option>
          );
        })}
      </select>
      {problem && (
        <span id={`${id}-problem`} className={styles.error}>
          {problem}
        </span>
      )}
    </div>
  );
}
