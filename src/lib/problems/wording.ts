// Every message people see when something fails, so they all sound the same: short, calm and
// with nothing technical in them.
export const WORDING = {
  ourSide: {
    title: 'Something went wrong on our side',
    description: "We've been told and we're on it. Please try again in a moment.",
  },
  offline: {
    title: 'You seem to be offline',
    description: 'Check your connection and try again. Nothing you typed has been lost.',
  },
  backOnline: { title: "You're back online", description: 'You can carry on where you left off.' },
  slow: { title: 'This is taking longer than usual', description: 'Please try again.' },
  tooMany: { title: 'Too many tries', description: 'Please wait a minute and try again.' },
  signedOut: { title: 'Your session ended', description: 'Please sign in again.' },
  noAccess: { title: "You don't have access to that", description: 'Ask an admin if you need it.' },
  tooLarge: { title: 'That file is too large', description: 'Try a file under 80MB.' },
  gone: { title: 'That no longer exists', description: "We've refreshed the page." },
  changed: {
    title: 'Someone else changed this',
    description: "We've loaded the latest version. Please check it and try again.",
  },
  updated: { title: "We've updated the site", description: 'Loading the newest version…' },
  partFailed: { title: "This part didn't load", description: 'The rest of the page still works.' },
} as const;

export type Wording = { title: string; description: string };

// What to say for a failed request, from its HTTP status. 0 means it never reached us.
export function wordingFor(status: number): Wording {
  if (status === 0) return WORDING.offline;
  if (status === 401) return WORDING.signedOut;
  if (status === 403) return WORDING.noAccess;
  if (status === 404) return WORDING.gone;
  if (status === 408 || status === 504) return WORDING.slow;
  if (status === 409) return WORDING.changed;
  if (status === 413) return WORDING.tooLarge;
  if (status === 429) return WORDING.tooMany;
  return WORDING.ourSide;
}

// The words of a failure as one sentence, for places that show a single line.
export const sentence = ({ title, description }: Wording) => `${title}. ${description}`;

// A short code staff can send me, made from the start of the request's ID.
export const referenceOf = (requestId: string) =>
  requestId.replace(/-/g, '').slice(0, 6).toUpperCase();

export const newRequestId = () => crypto.randomUUID();
