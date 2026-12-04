'use client';

import { useContext, useEffect, useId, useRef, useState, type DragEvent } from 'react';
import { FormValidationContext } from 'react-aria-components';
import { DocumentIcon, ImageIcon } from './icons';
import styles from './FilePicker.module.css';

export type FileKind = 'photo' | 'pdf' | 'photo-or-pdf' | 'sheet';

const ACCEPTS: Record<FileKind, string> = {
  photo: 'image/jpeg,image/png,image/webp',
  pdf: 'application/pdf',
  'photo-or-pdf': 'image/jpeg,image/png,image/webp,application/pdf',
  sheet: '.xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
};

const TYPES: Record<FileKind, string> = {
  photo: 'JPEG, PNG or WebP',
  pdf: 'PDF',
  'photo-or-pdf': 'JPEG, PNG, WebP or PDF',
  sheet: 'Excel (.xlsx)',
};

interface Props {
  name: string;
  kind: FileKind;
  label: string;
  maxMegabytes?: number;
  // Said beside the chosen file, such as when it will be saved.
  pending?: string;
  hint?: string;
  required?: boolean;
  tile?: boolean;
}

interface Chosen {
  file: File;
  preview: string | null;
}

const sizeText = (bytes: number) =>
  bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;

const fits = (file: File, accept: string) =>
  accept
    .split(',')
    .some((type) =>
      type.startsWith('.') ? file.name.toLowerCase().endsWith(type) : file.type === type,
    );

// A file box that shows what was chosen straight away: the photo itself, or the file's name.
// Files can be dropped on it too. It posts with its form like any file input.
export function FilePicker({
  name,
  kind,
  label,
  maxMegabytes,
  pending = 'Added when you save',
  hint,
  required,
  tile,
}: Props) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [chosen, setChosen] = useState<Chosen | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  const accept = ACCEPTS[kind];
  const formProblem = [useContext(FormValidationContext)[name] ?? []].flat()[0];
  const shownProblem = problem ?? formProblem;

  useEffect(() => () => void (chosen?.preview && URL.revokeObjectURL(chosen.preview)), [chosen]);

  useEffect(() => {
    const form = input.current?.form;
    const cleared = () => setChosen(null);
    form?.addEventListener('reset', cleared);
    return () => form?.removeEventListener('reset', cleared);
  }, []);

  const clear = () => {
    if (input.current) input.current.value = '';
    setChosen(null);
  };

  const take = (file: File | undefined) => {
    setProblem(null);
    if (!file) return setChosen(null);
    if (!fits(file, accept)) {
      clear();
      return setProblem(`Choose a ${TYPES[kind]} file`);
    }
    if (maxMegabytes && file.size > maxMegabytes * 1024 * 1024) {
      clear();
      return setProblem(
        `That file is ${sizeText(file.size)}. Choose one up to ${maxMegabytes} MB.`,
      );
    }
    setChosen({
      file,
      preview: file.type.startsWith('image/') ? URL.createObjectURL(file) : null,
    });
  };

  const drop = (event: DragEvent) => {
    event.preventDefault();
    setOver(false);
    const file = event.dataTransfer.files[0];
    if (!file || !input.current) return;
    const files = new DataTransfer();
    files.items.add(file);
    input.current.files = files.files;
    take(file);
  };

  return (
    <div
      className={styles.picker}
      data-tile={tile || undefined}
      data-chosen={chosen ? '' : undefined}
      data-over={over || undefined}
      data-invalid={shownProblem ? '' : undefined}
      onDragOver={(event) => {
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={drop}
    >
      <input
        ref={input}
        id={id}
        name={name}
        type="file"
        accept={accept}
        required={required}
        className={styles.input}
        onChange={(event) => take(event.currentTarget.files?.[0])}
      />
      <label htmlFor={id} className={styles.zone}>
        {chosen?.preview ? (
          // eslint-disable-next-line @next/next/no-img-element -- a preview of the chosen file
          <img src={chosen.preview} alt="" className={styles.preview} />
        ) : chosen ? (
          <span className={styles.icon}>
            <DocumentIcon />
          </span>
        ) : (
          <>
            <span className={styles.icon}>
              {kind === 'photo' ? <ImageIcon /> : <DocumentIcon />}
            </span>
            <strong>{label}</strong>
            <span>
              Click to choose, or drop it here. {TYPES[kind]}
              {maxMegabytes ? `, up to ${maxMegabytes} MB` : ''}.
            </span>
            {hint && <span>{hint}</span>}
          </>
        )}
        {chosen && <span className={styles.badge}>{pending}</span>}
      </label>
      {chosen && (
        <div className={styles.chosen}>
          <span className={styles.fileName} title={chosen.file.name}>
            {chosen.file.name}
          </span>
          <span className={styles.fileSize}>{sizeText(chosen.file.size)}</span>
          <button type="button" className={styles.link} onClick={() => input.current?.click()}>
            Change
          </button>
          <button type="button" className={styles.link} onClick={clear}>
            Clear
          </button>
        </div>
      )}
      {shownProblem && (
        <p className={styles.problem} role="alert">
          {shownProblem}
        </p>
      )}
    </div>
  );
}
