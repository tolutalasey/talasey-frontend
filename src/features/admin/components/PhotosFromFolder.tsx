'use client';

import { useState } from 'react';
import { staffStyles as styles } from '@/features/staff/client';
import { addPhotoByName, type PhotoResult } from '../photo-actions';

const LONGEST_SIDE = 1600;
const QUALITY = 0.85;
const AT_ONCE = 3;
const PHOTO = /\.(jpe?g|png|webp)$/i;

interface Progress {
  total: number;
  added: number;
  already: number;
  problems: Map<string, string[]>;
}

// Lead photos first, then the cut-outs, then the photos against a wall.
const order = (file: File) =>
  /category_hero/i.test(file.name) ? 0 : /\.png$/i.test(file.name) ? 1 : 2;

const photosIn = (list: FileList) => {
  const byName = new Map<string, File>();
  for (const file of Array.from(list)) {
    if (PHOTO.test(file.name) && !file.name.startsWith('.')) byName.set(file.name, file);
  }
  return [...byName.values()].sort((a, b) => order(a) - order(b) || a.name.localeCompare(b.name));
};

// Big studio photos are shrunk to WebP before they are sent, keeping any see-through background.
async function shrink(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, LONGEST_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Could not shrink'))),
      'image/webp',
      QUALITY,
    ),
  );
}

async function send(file: File): Promise<PhotoResult> {
  try {
    const form = new FormData();
    form.set('file', await shrink(file), file.name.replace(PHOTO, '.webp'));
    form.set('name', file.name);
    return await addPhotoByName(form);
  } catch {
    return { status: 'no-match', problem: 'The photo could not be read or sent' };
  }
}

export function PhotosFromFolder() {
  const [progress, setProgress] = useState<Progress | null>(null);
  const [running, setRunning] = useState(false);

  async function start(list: FileList | null) {
    if (!list) return;
    const photos = photosIn(list);
    const state: Progress = { total: photos.length, added: 0, already: 0, problems: new Map() };
    const show = () => setProgress({ ...state, problems: new Map(state.problems) });
    setRunning(true);
    show();
    let next = 0;
    const worker = async () => {
      for (let file = photos[next++]; file; file = photos[next++]) {
        const result = await send(file);
        if (result.status === 'added') state.added += 1;
        else if (result.status === 'already-there') state.already += 1;
        else {
          const problem = result.problem ?? 'Not matched';
          state.problems.set(problem, [...(state.problems.get(problem) ?? []), file.name]);
        }
        show();
      }
    };
    await Promise.all(Array.from({ length: AT_ONCE }, worker));
    setRunning(false);
  }

  const failed = progress
    ? [...progress.problems.values()].reduce((sum, names) => sum + names.length, 0)
    : 0;
  const done = progress ? progress.added + progress.already + failed : 0;

  return (
    <section className={`${styles.panel} ${styles.stack}`}>
      <h2>Photos from a folder</h2>
      <p>
        Choose a folder of product photos named the studio way, such as
        FTSCRDR1800-300C_Deco_Radiance_1800x300_Corten.png. Each photo goes on the product its SKU
        points to, tagged with its size, finish and colour, so the shop shows it when a customer
        picks those. Photos already added are skipped, so the same folder can be chosen again.
      </p>
      <div>
        <label className={styles.muted}>
          <input
            type="file"
            multiple
            disabled={running}
            onChange={(event) => void start(event.currentTarget.files)}
            {...{ webkitdirectory: '', directory: '' }}
          />
        </label>
      </div>
      {progress && (
        <>
          <p className={running ? undefined : styles.good}>
            {running
              ? `Sending ${done} of ${progress.total}…`
              : `Finished ${progress.total} photos.`}{' '}
            {progress.added} added, {progress.already} already there, {failed} not matched.
          </p>
          {[...progress.problems].map(([problem, names]) => (
            <details key={problem}>
              <summary>
                {problem} ({names.length})
              </summary>
              <ul>
                {names.map((name) => (
                  <li key={name}>{name}</li>
                ))}
              </ul>
            </details>
          ))}
        </>
      )}
      {running && <p className={styles.muted}>Keep this page open until it finishes.</p>}
    </section>
  );
}
