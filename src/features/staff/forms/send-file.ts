import { sentence, WORDING } from '@/lib/problems/wording';
import { uploadTicket, type Ticket, type TicketReply } from './upload-ticket';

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

async function ticket(): Promise<TicketReply> {
  if (held && Date.parse(held.expiresAt) - Date.now() > 60_000) return { ok: true, ticket: held };
  let reply = await uploadTicket();
  if (!reply.ok && !reply.signedOut) reply = await uploadTicket();
  held = reply.ok ? reply.ticket : null;
  return reply;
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

type Reply = { status: number; text: string };

const post = (file: File, to: SendTo, pass: Ticket, progress: (fraction: number) => void) =>
  new Promise<Reply>((resolve) => {
    const body = new FormData();
    body.set('file', file, file.name);
    const request = new XMLHttpRequest();
    request.open('POST', new URL(pathFor(to), pass.api).toString());
    request.setRequestHeader('authorization', `Bearer ${pass.ticket}`);
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) progress(event.loaded / event.total);
    };
    request.onload = () => resolve({ status: request.status, text: request.responseText });
    request.onerror = () => resolve({ status: 0, text: '' });
    request.send(body);
  });

// No answer, or the server was restarting for a deploy: the file never reached the API.
const passing = (status: number) =>
  status === 0 || status === 502 || status === 503 || status === 504;

const WAITS = [2_000, 5_000];

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Sends a chosen file straight to the API, reporting how far it has got. Big photos never pass
// through the website's own server, which can't take more than a few megabytes. A send that
// meets a restarting server is tried again quietly before anyone is told.
export async function sendFile(
  file: File,
  to: SendTo,
  progress: (fraction: number) => void,
): Promise<Sent> {
  const pass = await ticket();
  if (!pass.ok) {
    return {
      ok: false,
      problem: pass.signedOut
        ? 'You have been signed out. Sign in again in another tab, then save here again.'
        : notSent(),
    };
  }
  let reply = await post(file, to, pass.ticket, progress);
  for (const wait of WAITS) {
    if (!passing(reply.status) || !navigator.onLine) break;
    await pause(wait);
    reply = await post(file, to, pass.ticket, progress);
  }
  return reply.status >= 200 && reply.status < 300
    ? { ok: true, value: reply.text }
    : { ok: false, problem: problemOf(reply.status, reply.text) };
}
