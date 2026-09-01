import { NextResponse } from 'next/server';
import { revalidateTag, revalidatePath } from 'next/cache';

/**
 * Cache invalidation hook.
 *
 * The feeds are cached for 60-300 seconds, which is what makes a traffic spike
 * survivable. The cost of that is latency on genuinely breaking news, and this
 * endpoint is how the newsroom pays it back: after publishing, it expires the
 * affected tags so the story appears immediately rather than waiting out the
 * window (#118).
 *
 * Authenticated with CRON_SECRET. Without it this would be a free
 * "make the site re-render everything" endpoint — a trivial way to strip the
 * cache during exactly the traffic event the cache exists for.
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get('x-cron-secret') !== secret) {
    return NextResponse.json({ ok: false }, { status: 403 });
  }

  let body: { tags?: string[]; paths?: string[] };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, error: 'invalid body' }, { status: 400 });
  }

  const tags = (body.tags ?? []).slice(0, 20);
  const paths = (body.paths ?? []).slice(0, 20);

  for (const tag of tags) revalidateTag(tag);
  for (const path of paths) revalidatePath(path);

  return NextResponse.json({ ok: true, tags, paths });
}
