import { ApiError, type AssistantProductCard } from '@/api-client';
import { assistantIsOn } from '@/features/assistant';
import { getSearchRecords } from '@/features/search';
import { getAssistantClient } from '@/lib/commerce';
import { fromThisSite, visitorIp } from '@/lib/visitor-request';

const MAX_BODY_BYTES = 200_000;

// Cards for products with no photo in /admin get the one the site shows for them.
async function withPhotos(cards: AssistantProductCard[]): Promise<AssistantProductCard[]> {
  if (cards.every((card) => card.image)) return cards;
  const records = await getSearchRecords();
  return cards.map((card) => ({
    ...card,
    image: card.image ?? records.find((record) => record.handle === card.handle)?.thumbnail ?? null,
  }));
}

// Whether the chat button shows: only when the backend has the assistant switched on. Not kept
// by the browser or Vercel's edge, so the switch in /admin takes effect on the next page.
export async function GET() {
  return Response.json(
    { enabled: await assistantIsOn() },
    { headers: { 'cache-control': 'no-store' } },
  );
}

// The chat panel's messages, passed to the backend with the visitor's address for its limits.
export async function POST(request: Request) {
  if (!fromThisSite(request)) return Response.json({ error: 'Not allowed' }, { status: 403 });
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) {
    return Response.json({ error: 'That message is too long' }, { status: 413 });
  }
  try {
    const answer = await getAssistantClient().reply(JSON.parse(text), visitorIp(request));
    return Response.json(
      { reply: answer.reply, products: await withPhotos(answer.products) },
      { headers: { 'cache-control': 'no-store' } },
    );
  } catch (error) {
    const status = error instanceof ApiError ? error.status : 500;
    return Response.json({ error: 'No reply' }, { status: status === 429 ? 429 : 503 });
  }
}
