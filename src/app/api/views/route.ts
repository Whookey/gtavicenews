import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { isBotRequest } from '@/lib/bot-detection';
import { rateLimit, clientIp } from '@/lib/rate-limit';

/**
 * View counter.
 *
 * These numbers drive the trending module and the refresh priority queue, so
 * they are treated as editorial data rather than a vanity counter: bots are
 * filtered, and one client cannot inflate a page by looping the endpoint.
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  // 204 rather than 403 throughout: a crawler that receives an error may
  // retry, and there is nothing here worth telling a caller about.
  if (await isBotRequest()) return new NextResponse(null, { status: 204 });

  const { allowed } = rateLimit(`views:${clientIp(req)}`, 60, 60_000);
  if (!allowed) return new NextResponse(null, { status: 204 });

  let articleId: string;
  try {
    const body = (await req.json()) as { articleId?: string };
    if (!body.articleId || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(body.articleId)) {
      return new NextResponse(null, { status: 400 });
    }
    articleId = body.articleId;
  } catch {
    return new NextResponse(null, { status: 400 });
  }

  try {
    // An atomic increment in the database, not read-then-write: two concurrent
    // readers would otherwise both read N and both write N+1.
    await createAdminClient().rpc('increment_article_view', { p_article_id: articleId });
  } catch {
    // A dropped view is not worth a 500 on a page that rendered fine.
  }

  return new NextResponse(null, { status: 204 });
}
