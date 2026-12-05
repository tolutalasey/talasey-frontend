import { sentence, WORDING } from '@/lib/problems/wording';
import { uploadTicket, type Ticket } from './upload-ticket';

export type SendTo = 'photo' | 'pdf' | 'media' | `replace:${string}`;

export type Sent = { ok: true; value: string } | { ok: false; problem: string };

const PATHS: Record<'photo' | 'pdf' | 'media', string> = {
  photo: '/admin/uploads',
  pdf: '/admin/uploads/documents',
  media: '/admin/media',
};

const pathFor = (to: SendTo) =>
  to.startsWith('replace:')
    ? `/admin/media/${to.slice('replace:'.length)}/replace`
    : PATHS[to as keyof typeof PATHS];

let held: Ticket | null = null;

async function ticket(): Promise<Ticket | null> {
  if (held && Date.parse(held.expiresAt) - Date.now() > 60_000) return held;
  held = await uploadTicket().catch(() => null);
  return held;
}

const problemOf = (status: number, body: string) => {
  if (status === 413) return 'That file is too big. Choose one under 80 MB.';
  if (status >= 500) return notSent();
  try {
    const message = (JSON.parse(body) as { message?: unknown }).message;
    if (typeof message === 'string') return message;
    if (Array.isArray(message)) return message.join(' ');
  } catch {
    // Not a message from the API.
  }
  return notSent();
};

const notSent = () => sentence(navigator.onLine ? WORDING.ourSide : WORDING.offline);

// Sends a chosen file straight to the API, reporting how far it has got. Big photos never pass
// through the website's own server, which can't take more than a few megabytes.
export async function sendFile(
  file: File,
  to: SendTo,
  progress: (fraction: number) => void,
): Promise<Sent> {
  const pass = await ticket();
  if (!pass) return { ok: false, problem: 'Sign in again to send files.' };
  const body = new FormData();
  body.set('file', file, file.name);
  return new Promise((resolve) => {
    const request = new XMLHttpRequest();
    request.open('POST', new URL(pathFor(to), pass.api).toString());
    request.setRequestHeader('authorization', `Bearer ${pass.ticket}`);
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) progress(event.loaded / event.total);
    };
    request.onload = () =>
      resolve(
        request.status >= 200 && request.status < 300
          ? { ok: true, value: request.responseText }
          : { ok: false, problem: problemOf(request.status, request.responseText) },
      );
    request.onerror = () => resolve({ ok: false, problem: notSent() });
    request.send(body);
  });
}
