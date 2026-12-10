import { connection } from 'next/server';

// Which commit this deploy was built from, so the speed check knows when a push is live.
export async function GET() {
  await connection();
  return Response.json(
    { commit: process.env.VERCEL_GIT_COMMIT_SHA ?? null },
    { headers: { 'cache-control': 'no-store' } },
  );
}
