import { NextResponse } from 'next/server';
import { apiUrl } from '@/lib/commerce';
import { staffApi } from '@/features/staff';

// A short-lived pass for this browser to send a big file straight to the API. A plain address
// rather than a server action, so a page opened before a deploy can still get one.
export async function POST() {
  const { data, response } = await (await staffApi()).POST('/admin/upload-ticket');
  if (!data) {
    return NextResponse.json(null, { status: response.status === 401 ? 401 : 502 });
  }
  return NextResponse.json(
    { api: apiUrl(), ...data },
    { headers: { 'cache-control': 'no-store' } },
  );
}
