'use client';

import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type DragEvent,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { reportProblem } from '@/lib/report-problem';
import { sendFile, type Sent } from '../forms/send-file';
import { announceFormChange } from '../forms/StaffForm';
import { useBeforeSave } from '../forms/uploads-context';
import { ImageIcon } from './icons';
import styles from './FilePicker.module.css';

const ACCEPT = 'image/jpeg,image/png,image/webp';

interface Props {
  // Where the sent photos go when the form saves: a list of { url, width, height }.
  name: string;
  label: string;
  maxMegabytes: number;
  hint?: string;
  // Fields for each chosen photo, such as what it shows, named by its place in the list.
  describe?: (index: number) => ReactNode;
  // The id of an element elsewhere in the form to list the chosen photos in, where there is room.
  listInto?: string;
}

interface Chosen {
  key: string;
  file: File;
  preview: string;
  sending: Promise<Sent>;
}

const sendPhoto = (file: File) => sendFile(file, 'photo', () => undefined);

const noChanges = () => () => {};

const megabytes = (bytes: number) => (bytes / (1024 * 1024)).toFixed(1);

// Photos chosen or dropped several at a time. Each starts on its way to the API as soon as it is
// chosen, so full-size photos get through and saving only waits for any still being sent. The
// saved photos are added in the order chosen.
export function PhotosPicker({ name, label, maxMegabytes, hint, describe, listInto }: Props) {
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [chosen, setChosen] = useState<Chosen[]>([]);
  const [problem, setProblem] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);
  const beforeSave = useBeforeSave();
  const listBox = useSyncExternalStore(
    noChanges,
    () => (listInto ? document.getElementById(listInto) : null),
    () => null,
  );
  const changed = useRef(false);

  useEffect(() => {
    if (changed.current) announceFormChange(box.current);
    changed.current = true;
  }, [chosen.length]);

  useEffect(() => {
    if (!beforeSave || chosen.length === 0) return;
    return beforeSave(async () => {
      const sent: unknown[] = [];
      for (const [index, photo] of chosen.entries()) {
        setProgress(`Sending photo ${index + 1} of ${chosen.length}`);
        let result = await photo.sending;
        if (!result.ok) {
          photo.sending = sendPhoto(photo.file);
          result = await photo.sending;
        }
        if (!result.ok) {
          setProgress(null);
          reportProblem({
            area: 'admin',
            message: `Sending a file failed: ${result.problem}`,
            detail: `${photo.file.name}, ${megabytes(photo.file.size)} MB, ${photo.file.type}`,
          });
          return { field: name, problem: `${photo.file.name}: ${result.problem}` };
        }
        sent.push(JSON.parse(result.value));
      }
      setProgress(null);
      return { field: name, value: JSON.stringify(sent) };
    });
  }, [beforeSave, chosen, name]);

  useEffect(() => {
    const form = input.current?.form;
    const cleared = () => setChosen([]);
    form?.addEventListener('reset', cleared);
    return () => form?.removeEventListener('reset', cleared);
  }, []);

  useEffect(() => () => chosen.forEach((photo) => URL.revokeObjectURL(photo.preview)), [chosen]);

  const take = (files: FileList | null) => {
    const list = [...(files ?? [])];
    const wrongType = list.filter((file) => !ACCEPT.split(',').includes(file.type));
    const tooBig = list.filter((file) => file.size > maxMegabytes * 1024 * 1024);
    const fine = list.filter((file) => !wrongType.includes(file) && !tooBig.includes(file));
    setProblem(
      [
        wrongType.length > 0 &&
          `${wrongType.map((file) => file.name).join(', ')}: choose JPEG, PNG or WebP photos.`,
        tooBig.length > 0 &&
          `${tooBig.map((file) => file.name).join(', ')}: over ${maxMegabytes} MB.`,
      ]
        .filter(Boolean)
        .join(' ') || null,
    );
    const added = fine.map((file) => ({
      key: `${file.name}-${file.size}-${file.lastModified}`,
      file,
      preview: URL.createObjectURL(file),
      sending: sendPhoto(file),
    }));
    setChosen((now) => [...now, ...added]);
    if (input.current) input.current.value = '';
  };

  const drop = (event: DragEvent) => {
    event.preventDefault();
    setOver(false);
    take(event.dataTransfer.files);
  };

  const remove = (key: string) => setChosen((now) => now.filter((other) => other.key !== key));

  const list = (
    <ul
      className={describe ? styles.described : styles.several}
      aria-label="Photos to add when you save"
    >
      {chosen.map((photo, index) => (
        <li key={photo.key}>
          {/* eslint-disable-next-line @next/next/no-img-element -- a preview of the chosen file */}
          <img src={photo.preview} alt="" />
          <span className={styles.fileName} title={photo.file.name}>
            {photo.file.name}
          </span>
          {describe?.(index)}
          <button type="button" className={styles.link} onClick={() => remove(photo.key)}>
            Remove
          </button>
        </li>
      ))}
    </ul>
  );

  return (
    <div
      ref={box}
      className={styles.picker}
      data-tile=""
      data-over={over || undefined}
      data-invalid={problem ? '' : undefined}
      onDragOver={(event) => {
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={drop}
    >
      <input type="hidden" name={name} value={chosen.map((photo) => photo.key).join('|')} />
      <input
        ref={input}
        id={id}
        type="file"
        accept={ACCEPT}
        multiple
        className={styles.input}
        onChange={(event) => take(event.currentTarget.files)}
      />
      <label htmlFor={id} className={styles.zone}>
        <span className={styles.icon}>
          <ImageIcon />
        </span>
        <strong>{label}</strong>
        <span>
          Click to choose, or drop them here. Several at once is fine. JPEG, PNG or WebP, up to{' '}
          {maxMegabytes} MB each.
        </span>
        {hint && <span>{hint}</span>}
      </label>
      {chosen.length > 0 && listBox ? createPortal(list, listBox) : chosen.length > 0 && list}
      {progress && (
        <p className={styles.fileSize} role="status">
          {progress}
        </p>
      )}
      {problem && (
        <p className={styles.problem} role="alert">
          {problem}
        </p>
      )}
    </div>
  );
}
