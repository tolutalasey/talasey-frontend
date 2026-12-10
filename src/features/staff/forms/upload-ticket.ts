export interface Ticket {
  api: string;
  ticket: string;
  expiresAt: string;
}

export type TicketReply = { ok: true; ticket: Ticket } | { ok: false; signedOut: boolean };

export async function uploadTicket(): Promise<TicketReply> {
  const response = await fetch('/api/staff/upload-ticket/', { method: 'POST' }).catch(() => null);
  if (!response?.ok) return { ok: false, signedOut: response?.status === 401 };
  return { ok: true, ticket: (await response.json()) as Ticket };
}
