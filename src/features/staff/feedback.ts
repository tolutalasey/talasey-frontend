import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';

// After a staff action: back to a page with what happened in the address, so the result shows
// without JavaScript and survives a reload. The page is drawn again from fresh data, so a change
// such as a new photo shows straight away.
function backTo(path: string, key: 'message' | 'error', note: string): never {
  revalidatePath(path.split('?')[0] ?? path);
  redirect(`${path}${path.includes('?') ? '&' : '?'}${key}=${encodeURIComponent(note)}`);
}

export function done(path: string, message: string): never {
  backTo(path, 'message', message);
}

export function failed(path: string, problem: string): never {
  backTo(path, 'error', problem);
}
