import 'server-only';
import { cacheLife, cacheTag } from 'next/cache';
import { cacheTags } from '@/lib/cache-tags';
import { getAssistantClient } from '@/lib/commerce';

// Whether the chat button shows. Kept on the server and dropped the moment staff switch it,
// so switching off hides it at once instead of after a cache runs out.
export async function assistantIsOn(): Promise<boolean> {
  'use cache: remote';
  cacheTag(cacheTags.assistant);
  cacheLife('minutes');
  return getAssistantClient()
    .enabled()
    .catch(() => false);
}
