'use server';

import { redirect } from 'next/navigation';
import { uploadDocument, uploadPhoto } from '@/features/admin';
import {
  done,
  failed,
  type FormResult,
  refused,
  saved,
  staffAction,
  staffApi,
  staffStep,
  text,
} from '@/features/staff';
import { dataFromForm, uploadPaths, type Field, type Uploaded } from './fields';
import { liveEntries, unsavedEntries } from './live-content';
import { fromLondonTime } from '@/lib/london-time';
import type { ContentTypeInfo } from './types';

const problemText = (error: unknown) => {
  const message = (error as { message?: unknown } | undefined)?.message;
  return Array.isArray(message)
    ? message.join('\n')
    : String(message ?? 'That did not work. Try again.');
};

async function typeInfo(type: string): Promise<ContentTypeInfo | undefined> {
  const { data = [] } = await (await staffApi()).GET('/content/types');
  return (data as ContentTypeInfo[]).find((entry) => entry.type === type);
}

type Built =
  { ok: true; data: Record<string, unknown> } | { ok: false; field: string; problem: string };

// The document's data from the form, with any chosen photos and PDFs sent to the library first.
async function formData(fields: Field[], form: FormData): Promise<Built> {
  const uploaded: Uploaded = {};
  for (const { path, kind } of uploadPaths(fields, form)) {
    const field = `${path}.file`;
    if (kind === 'file') {
      const result = await uploadDocument(form, field);
      if (!result.ok) return { ok: false, field, problem: result.problem };
      if (result.url) uploaded[path] = result.url;
      continue;
    }
    const result = await uploadPhoto(form, field);
    if (!result.ok) return { ok: false, field, problem: result.problem };
    if (result.photo) {
      uploaded[path] = {
        src: result.photo.url,
        width: result.photo.width,
        height: result.photo.height,
      };
    }
  }
  return { ok: true, data: dataFromForm(fields, form, uploaded) };
}

// A new entry filled in from its type's own fields in the New entry dialog, saved as a draft.
export const createEntry = staffAction(
  'Create entry',
  async (_: FormResult | null, form: FormData): Promise<FormResult> => {
    const info = await typeInfo(text(form, 'type') ?? '');
    if (!info) return refused('Unknown content type');
    const built = await formData(info.fields, form);
    if (!built.ok) return refused(built.problem, { [built.field]: built.problem });
    const { data, error } = await (
      await staffApi()
    ).POST('/content/documents', { body: { type: info.type, data: built.data } });
    if (!data) return refused(problemText(error));
    return saved(
      'Draft created. Nothing reaches the site until you publish it.',
      [`/content/${info.type}/`],
      `/content/edit/${data.id}/`,
    );
  },
);

// Opens a page the site shows but nobody has saved in /content: its entry starts from what
// shoppers see now and is published straight away, so the editor and the site agree.
export const editLiveContent = staffStep('Edit live content', async (form: FormData) => {
  const type = text(form, 'type') ?? '';
  const entry = liveEntries(type).find((live) => live.key === text(form, 'key'));
  const list = `/content/${type}/`;
  if (!entry) failed(list, 'That page is not on the site any more');
  const api = await staffApi();
  const { data, error } = await api.POST('/content/documents', {
    body: { type, data: entry.data },
  });
  if (!data) failed(list, problemText(error));
  await api.POST('/content/documents/{id}/publish', { params: { path: { id: data.id } } });
  redirect(`/content/edit/${data.id}/`);
});

const BATCH = 5;

// Saves and publishes every page of a type that the site shows but nobody has saved yet, so all
// of them can be edited here. Each goes live with the words shoppers already see.
export const loadBuiltIn = staffStep('Load built in', async (form: FormData) => {
  const type = text(form, 'type') ?? '';
  const level = text(form, 'kind');
  const list = text(form, 'list') ?? `/content/${type}/`;
  const api = await staffApi();
  const { data: saved } = await api.GET('/content/documents', { params: { query: { type } } });
  if (!saved) failed(list, 'Could not read the saved pages. Try again.');
  const entries = unsavedEntries(
    type,
    saved.map((document) => document.key),
  ).filter((entry) => !level || entry.data.kind === level);

  const outcomes: ('live' | 'draft' | 'failed')[] = [];
  for (let start = 0; start < entries.length; start += BATCH) {
    const batch = entries.slice(start, start + BATCH);
    outcomes.push(
      ...(await Promise.all(
        batch.map(async (entry) => {
          const { data } = await api.POST('/content/documents', {
            body: { type, data: entry.data },
          });
          if (!data) return 'failed' as const;
          const { error } = await api.POST('/content/documents/{id}/publish', {
            params: { path: { id: data.id } },
          });
          return error ? ('draft' as const) : ('live' as const);
        }),
      )),
    );
  }
  const count = (outcome: string) => outcomes.filter((each) => each === outcome).length;
  const drafts = count('draft');
  const failures = count('failed');
  done(
    list,
    [
      `${count('live')} loaded and live, matching the site.`,
      drafts > 0 &&
        `${drafts} saved as drafts: the site keeps showing them, and each says what to fix before publishing.`,
      failures > 0 && `${failures} could not be loaded. Try again.`,
    ]
      .filter(Boolean)
      .join(' '),
  );
});

export const deleteContent = staffStep('Delete content', async (form: FormData) => {
  const id = text(form, 'id') ?? '';
  const list = `/content/${text(form, 'type') ?? ''}/`;
  const { error } = await (
    await staffApi()
  ).DELETE('/content/documents/{id}', { params: { path: { id } } });
  if (error) failed(list, problemText(error));
  done(list, 'Deleted. It can be brought back from the change log.');
});

// One form, several buttons: save the draft, then publish or unpublish it if asked to.
export const saveContent = staffAction(
  'Save content',
  async (_: FormResult | null, form: FormData): Promise<FormResult> => {
    const id = text(form, 'id') ?? '';
    const page = `/content/edit/${id}/`;
    const intent = text(form, 'intent') ?? 'save';
    const api = await staffApi();
    const info = await typeInfo(text(form, 'type') ?? '');
    if (!info) return refused('Unknown content type');
    const list = `/content/${info.type}/`;

    if (intent === 'delete') {
      const { error } = await api.DELETE('/content/documents/{id}', { params: { path: { id } } });
      if (error) return refused(problemText(error));
      return saved('Deleted. It can be brought back from the change log.', [list], list);
    }

    const built = await formData(info.fields, form);
    if (!built.ok) return refused(built.problem, { [built.field]: built.problem });
    const draft = await api.PUT('/content/documents/{id}', {
      params: { path: { id } },
      body: { data: built.data },
    });
    if (!draft.data) return refused(problemText(draft.error));

    const step = STEPS[intent];
    if (!step)
      return saved('Draft saved. The site still shows the published version.', [page, list]);
    const { error } = await step(api, id, form);
    if (error) return refused(`The draft is saved, but: ${problemText(error)}`);
    return saved(step.done, [page, list]);
  },
);

type Api = Awaited<ReturnType<typeof staffApi>>;
type Step = ((api: Api, id: string, form: FormData) => Promise<{ error?: unknown }>) & {
  done: string;
};

const step = (
  done: string,
  run: (api: Api, id: string, form: FormData) => Promise<{ error?: unknown }>,
) => Object.assign(run, { done });

const STEPS: Record<string, Step | undefined> = {
  publish: step('Published. The site shows it now.', (api, id) =>
    api.POST('/content/documents/{id}/publish', { params: { path: { id } } }),
  ),
  release: step(
    'Draft saved and added to the release. It goes live with the release.',
    (api, id, form) =>
      api.POST('/content/releases/{id}/items', {
        params: { path: { id: text(form, 'releaseId') ?? '' } },
        body: { documentId: id },
      }),
  ),
  unpublish: step('Taken off the site. The draft is kept.', (api, id) =>
    api.POST('/content/documents/{id}/unpublish', { params: { path: { id } } }),
  ),
};

const RELEASES = '/content/releases/';

const releaseId = (form: FormData) => text(form, 'releaseId') ?? '';

export const startRelease = staffAction(
  'Start release',
  async (_: FormResult | null, form: FormData): Promise<FormResult> => {
    const { error } = await (
      await staffApi()
    ).POST('/content/releases', { body: { name: text(form, 'name') ?? '' } });
    if (error) return refused(problemText(error), { name: problemText(error) });
    return saved('Release started. Add drafts to it from their edit pages.', [RELEASES]);
  },
);

// One form per release, several buttons: schedule, publish now, unschedule or delete.
export const changeRelease = staffStep('Change release', async (form: FormData) => {
  const api = await staffApi();
  const path = { params: { path: { id: releaseId(form) } } };
  const intent = text(form, 'intent');

  if (intent === 'schedule') {
    const publishAt = fromLondonTime(text(form, 'publishAt') ?? '');
    if (!publishAt) failed(RELEASES, 'Pick a date and time for the release');
    const { error } = await api.POST('/content/releases/{id}/schedule', {
      ...path,
      body: { publishAt: publishAt.toISOString() },
    });
    if (error) failed(RELEASES, problemText(error));
    done(RELEASES, 'Scheduled. Everything in it goes live together at that time.');
  }
  if (intent === 'unschedule') {
    const { error } = await api.POST('/content/releases/{id}/unschedule', path);
    if (error) failed(RELEASES, problemText(error));
    done(RELEASES, 'No longer scheduled. Nothing has changed on the site.');
  }
  if (intent === 'publish') {
    const { error } = await api.POST('/content/releases/{id}/publish', path);
    if (error) failed(RELEASES, `Nothing was published.\n${problemText(error)}`);
    done(RELEASES, 'Published. Everything in the release is on the site now.');
  }
  if (intent === 'delete') {
    const { error } = await api.DELETE('/content/releases/{id}', path);
    if (error) failed(RELEASES, problemText(error));
    done(RELEASES, 'Release deleted. The drafts in it are kept.');
  }
  failed(RELEASES, 'Choose what to do with the release');
});

export const removeFromRelease = staffStep('Remove from release', async (form: FormData) => {
  const { error } = await (
    await staffApi()
  ).DELETE('/content/releases/{id}/items/{documentId}', {
    params: { path: { id: releaseId(form), documentId: text(form, 'documentId') ?? '' } },
  });
  if (error) failed(RELEASES, problemText(error));
  done(RELEASES, 'Taken out of the release. The draft is kept.');
});

// What is in the editor right now, for the live preview. Nothing is saved or logged, and photos
// chosen but not yet uploaded appear once the draft is saved.
export async function stagePreview(form: FormData): Promise<boolean> {
  const id = text(form, 'id') ?? '';
  const info = await typeInfo(text(form, 'type') ?? '');
  if (!info) return false;
  const { error } = await (
    await staffApi()
  ).PUT('/content/documents/{id}/preview', {
    params: { path: { id } },
    body: { data: dataFromForm(info.fields, form, {}) },
  });
  return !error;
}
