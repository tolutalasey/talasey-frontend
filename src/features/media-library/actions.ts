'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { apiUrl } from '@/lib/commerce';
import { done, failed, sessionToken, staffApi, text } from '@/features/staff';
import type { OldSiteProgress } from './types';

const LIBRARY = '/admin/media/';
const OLD_SITE_BATCH = 10;
const TIME_BUDGET_MS = 40_000;

const pageOf = (id: string) => `${LIBRARY}${id}/`;

const problemOf = (body: unknown, fallback: string) => {
  const message = (body as { message?: unknown } | null)?.message;
  return Array.isArray(message)
    ? message.join('\n')
    : typeof message === 'string'
      ? message
      : fallback;
};

// Photos and PDFs go to the API as they are, so it can check what they really are.
async function sendFile(path: string, file: File, name?: string) {
  const body = new FormData();
  body.set('file', file, file.name);
  if (name) body.set('name', name);
  const response = await fetch(new URL(path, apiUrl()), {
    method: 'POST',
    body,
    headers: { authorization: `Bearer ${(await sessionToken()) ?? ''}` },
  });
  if (response.status === 413)
    return { ok: false as const, problem: 'Choose a file smaller than 25 MB' };
  const result = (await response.json().catch(() => null)) as { id?: string } | null;
  return response.ok && result?.id
    ? { ok: true as const, id: result.id }
    : { ok: false as const, problem: problemOf(result, 'The file could not be saved') };
}

const chosen = (form: FormData) => {
  const file = form.get('file');
  return file instanceof File && file.size > 0 ? file : null;
};

export async function addMedia(form: FormData) {
  const file = chosen(form);
  if (!file) failed(LIBRARY, 'Choose a photo or a PDF');
  const sent = await sendFile('/admin/media', file, text(form, 'name') ?? undefined);
  if (!sent.ok) failed(LIBRARY, sent.problem);
  revalidatePath(LIBRARY);
  done(pageOf(sent.id), 'Added to the library. Copy its address to use it on a page.');
}

export async function replaceMedia(form: FormData) {
  const id = text(form, 'id') ?? '';
  const file = chosen(form);
  if (!file) failed(pageOf(id), 'Choose the new file');
  const sent = await sendFile(`/admin/media/${id}/replace`, file);
  if (!sent.ok) failed(pageOf(id), sent.problem);
  revalidatePath(LIBRARY);
  done(pageOf(id), 'Replaced. Every page using it shows the new file within a few minutes.');
}

export async function renameMedia(form: FormData) {
  const id = text(form, 'id') ?? '';
  const { error } = await (
    await staffApi()
  ).PATCH('/admin/media/{id}', {
    params: { path: { id } },
    body: { name: text(form, 'name') ?? '' },
  });
  if (error) failed(pageOf(id), problemOf(error, 'The name could not be saved'));
  done(pageOf(id), 'Name saved.');
}

export async function deleteMedia(form: FormData) {
  const id = text(form, 'id') ?? '';
  if (form.get('confirm') !== 'on') failed(pageOf(id), 'Tick the box to confirm the delete');
  const { error } = await (
    await staffApi()
  ).DELETE('/admin/media/{id}', {
    params: { path: { id } },
  });
  if (error) failed(pageOf(id), problemOf(error, 'The file could not be deleted'));
  revalidatePath(LIBRARY);
  done(LIBRARY, 'Deleted from the library.');
}

// Copies the current site's files across in small batches until the time runs short; clicking
// again carries on.
export async function moveOldSiteFiles(form: FormData) {
  const started = Date.now();
  const api = await staffApi();
  let retry = form.get('retry') === 'on';
  let moved = 0;
  let entries = 0;
  let progress: OldSiteProgress;
  do {
    const { data, error } = await api.POST('/admin/media/old-site', {
      body: { limit: OLD_SITE_BATCH, retry },
    });
    if (!data) failed(LIBRARY, problemOf(error, 'The files could not be copied. Try again.'));
    retry = false;
    moved += data.moved;
    entries += data.entriesChanged;
    progress = data;
  } while (progress.moved > 0 && progress.left > 0 && Date.now() - started < TIME_BUDGET_MS);
  const { left, failed: failures } = progress;
  revalidatePath(LIBRARY);
  const summary = [
    `${moved} files copied into the library and ${entries} pages now use them.`,
    left > 0
      ? `${left} still to copy: click again to carry on.`
      : 'Nothing is left on the current site.',
    failures.length > 0 && `${failures.length} could not be copied; they are listed below.`,
  ]
    .filter(Boolean)
    .join(' ');
  redirect(`${LIBRARY}?message=${encodeURIComponent(summary)}`);
}
