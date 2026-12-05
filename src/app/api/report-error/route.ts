import { NextResponse, type NextRequest } from 'next/server';
import { apiUrl } from '@/lib/commerce';
import { sessionToken } from '@/features/staff';

// Passes a problem a page ran into on to the error log, with who was signed in when it was staff.
export async function POST(request: NextRequest) {
  const body = await request.text();
  if (body.length > 16_000) return new NextResponse(null, { status: 413 });
  const token = await sessionToken();
  await fetch(new URL('/errors', apiUrl()), {
    method: 'POST',
    body,
    headers: {
      'content-type': 'application/json',
      'user-agent': request.headers.get('user-agent') ?? '',
      'x-forwarded-for': request.headers.get('x-forwarded-for') ?? '',
      ...(token && { authorization: `Bearer ${token}` }),
    },
  }).catch(() => undefined);
  return new NextResponse(null, { status: 204 });
}
