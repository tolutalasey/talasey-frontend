'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { apiUrl } from '@/lib/commerce';
import {
  failed,
  type FormResult,
  problemText,
  refused,
  saved,
  sessionToken,
  staffAction,
  staffApi,
  staffStep,
  text,
} from '@/features/staff';
import { LIBRARY, libraryHref } from './library-href';
import type { OldSiteProgress } from './types';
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
async function sendFile(path: string, file: File, fields: Record<string, string | null> = {}) {
  const body = new FormData();
  body.set('file', file, file.name);
  for (const [field, value] of Object.entries(fields)) if (value) body.set(field, value);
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

const fileProblem = (problem: string) => refused(problem, { file: problem });

// A file the browser already sent straight to the API: its id there.
const sentId = (form: FormData) => {
  const value = form.get('file');
  if (typeof value !== 'string' || !value) return null;
  try {
    const { id } = JSON.parse(value) as { id?: unknown };
    return typeof id === 'string' ? id : null;
  } catch {
    return null;
  }
};

async function settleSent(id: string, form: FormData): Promise<FormResult> {
  const api = await staffApi();
  const name = text(form, 'name');
  const folderId = text(form, 'folderId');
  if (name) {
    await api.PATCH('/admin/media/{id}', { params: { path: { id } }, body: { name } });
  }
  if (folderId) await api.POST('/admin/media/move', { body: { ids: [id], folderId } });
  return saved(
    'Added to the library. Copy its address to use it on a page.',
    [LIBRARY],
    pageOf(id),
  );
}

export const addMedia = staffAction(
  'Add media',
  async (_: FormResult | null, form: FormData): Promise<FormResult> => {
    const already = sentId(form);
    if (already) return settleSent(already, form);
    const file = chosen(form);
    if (!file) return fileProblem('Choose a photo or a PDF');
    const sent = await sendFile('/admin/media', file, {
      name: text(form, 'name'),
      folderId: text(form, 'folderId'),
    });
    if (!sent.ok) return fileProblem(sent.problem);
    return saved(
      'Added to the library. Copy its address to use it on a page.',
      [LIBRARY],
      pageOf(sent.id),
    );
  },
);

export const replaceMedia = staffAction(
  'Replace media',
  async (_: FormResult | null, form: FormData): Promise<FormResult> => {
    const id = text(form, 'id') ?? '';
    if (sentId(form) === id) {
      return saved('Replaced. Every page using it shows the new file within a few minutes.', [
        LIBRARY,
        pageOf(id),
      ]);
    }
    const file = chosen(form);
    if (!file) return fileProblem('Choose the new file');
    const sent = await sendFile(`/admin/media/${id}/replace`, file);
    if (!sent.ok) return fileProblem(sent.problem);
    return saved('Replaced. Every page using it shows the new file within a few minutes.', [
      LIBRARY,
      pageOf(id),
    ]);
  },
);

export const moveMedia = staffAction(
  'Move media',
  async (_: FormResult | null, form: FormData): Promise<FormResult> => {
    const ids = form.getAll('ids').filter((id): id is string => typeof id === 'string');
    if (ids.length === 0) return refused('Tick the files to move first');
    const folderId = text(form, 'folderId');
    const { data, error } = await (
      await staffApi()
    ).POST('/admin/media/move', { body: { ids, folderId } });
    if (!data) return refused(problemText(error, 'The files could not be moved'));
    const pages = ids.length === 1 ? [LIBRARY, pageOf(ids[0] ?? '')] : [LIBRARY];
    return saved(data.moved === 1 ? 'File moved.' : `${data.moved} files moved.`, pages);
  },
);

export const createFolder = staffAction(
  'Create folder',
  async (_: FormResult | null, form: FormData): Promise<FormResult> => {
    const parentId = text(form, 'parentId');
    const { data, error } = await (
      await staffApi()
    ).POST('/admin/media-folders', { body: { name: text(form, 'name') ?? '', parentId } });
    if (!data) {
      const problem = problemText(error, 'The folder could not be made');
      return refused(problem, { name: problem });
    }
    return saved(`Folder "${data.name}" made.`, [LIBRARY], libraryHref({ folder: data.id }));
  },
);

export const renameFolder = staffAction(
  'Rename folder',
  async (_: FormResult | null, form: FormData): Promise<FormResult> => {
    const id = text(form, 'id') ?? '';
    const { error } = await (
      await staffApi()
    ).PATCH('/admin/media-folders/{id}', {
      params: { path: { id } },
      body: { name: text(form, 'name') ?? '' },
    });
    if (error) {
      const problem = problemText(error, 'The name could not be saved');
      return refused(problem, { name: problem });
    }
    return saved('Folder renamed.', [LIBRARY]);
  },
);

export const deleteFolder = staffAction(
  'Delete folder',
  async (_: FormResult | null, form: FormData): Promise<FormResult> => {
    const id = text(form, 'id') ?? '';
    const parentId = text(form, 'parentId');
    const { error } = await (
      await staffApi()
    ).DELETE('/admin/media-folders/{id}', { params: { path: { id } } });
    if (error) return refused(problemText(error, 'The folder could not be deleted'));
    return saved('Folder deleted.', [LIBRARY], libraryHref({ folder: parentId ?? undefined }));
  },
);

export const renameMedia = staffAction(
  'Rename media',
  async (_: FormResult | null, form: FormData): Promise<FormResult> => {
    const id = text(form, 'id') ?? '';
    const { error } = await (
      await staffApi()
    ).PATCH('/admin/media/{id}', {
      params: { path: { id } },
      body: { name: text(form, 'name') ?? '' },
    });
    if (error) {
      const problem = problemText(error, 'The name could not be saved');
      return refused(problem, { name: problem });
    }
    return saved('Name saved.', [LIBRARY, pageOf(id)]);
  },
);

export const deleteMedia = staffAction(
  'Delete media',
  async (_: FormResult | null, form: FormData): Promise<FormResult> => {
    const id = text(form, 'id') ?? '';
    if (form.get('confirm') !== 'on') return refused('Confirm the delete first');
    const { error } = await (
      await staffApi()
    ).DELETE('/admin/media/{id}', {
      params: { path: { id } },
    });
    if (error) return refused(problemText(error, 'The file could not be deleted'));
    return saved('Deleted from the library.', [LIBRARY], LIBRARY);
  },
);

// Copies the current site's files across in small batches until the time runs short; clicking
// again carries on.
export const moveOldSiteFiles = staffStep('Move old site files', async (form: FormData) => {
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
});
