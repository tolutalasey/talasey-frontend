'use server';

import { apiUrl } from '@/lib/commerce';
import { requireStaff, sessionToken } from '@/features/staff';
import { guarded } from '@/lib/problems/guard.server';
import { sentence, wordingFor } from '@/lib/problems/wording';

export interface PhotoResult {
  status: 'added' | 'already-there' | 'no-match';
  product?: string;
  problem?: string;
}

// Sends one photo to the product its file name points to.
export const addPhotoByName = guarded(
  'admin',
  'Adding a photo by its name',
  async (form: FormData): Promise<PhotoResult> => {
    if (!(await requireStaff('admin', 'catalogue')).allowed) {
      return { status: 'no-match', problem: 'Only catalogue staff can add photos' };
    }
    const response = await fetch(new URL('/admin/products/photos-by-name', apiUrl()), {
      method: 'POST',
      body: form,
      headers: { authorization: `Bearer ${(await sessionToken()) ?? ''}` },
    });
    const result = (await response.json().catch(() => null)) as PhotoResult | null;
    if (response.ok && result) return result;
    return {
      status: 'no-match',
      problem: result?.problem ?? sentence(wordingFor(response.status)),
    };
  },
  ({ message, reference }): PhotoResult => ({
    status: 'no-match',
    problem: reference ? `${message} Ref ${reference}` : message,
  }),
  sessionToken,
);
