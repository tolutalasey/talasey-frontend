import { headerSuggestions } from '@/features/site-search';

const MAX_QUERY = 100;
const MIN_QUERY = 2;

// What the header search shows as someone types. Cached briefly at the edge per query.
export async function GET(request: Request) {
  const query = (new URL(request.url).searchParams.get('q') ?? '').trim().slice(0, MAX_QUERY);
  if (query.length < MIN_QUERY) return Response.json(null, { status: 400 });
  return Response.json(await headerSuggestions(query), {
    headers: { 'cache-control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=300' },
  });
}
