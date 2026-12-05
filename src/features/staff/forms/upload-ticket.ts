'use server';

import { apiUrl } from '@/lib/commerce';
import { staffApi } from '../session.server';

export interface Ticket {
  api: string;
  ticket: string;
  expiresAt: string;
}

// A short-lived pass for this browser to send a big file straight to the API.
export async function uploadTicket(): Promise<Ticket | null> {
  const { data } = await (await staffApi()).POST('/admin/upload-ticket');
  return data ? { api: apiUrl(), ...data } : null;
}
