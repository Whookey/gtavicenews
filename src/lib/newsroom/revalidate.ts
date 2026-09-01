/**
 * Tells the running site to expire its caches.
 *
 * The newsroom writes to Postgres; Next serves from its own data cache. Those
 * are separate systems, so an INSERT is invisible to readers until the cache
 * window rolls over. For a guide that is fine. For a Rockstar announcement it
 * is the difference between being first and being an hour late — which, on a
 * story every outlet is covering simultaneously, decides who ranks.
 *
 * Deliberately best-effort: a failed revalidation call must never fail a
 * publish that already succeeded. The worst case is the story appearing when
 * the normal 60-second window expires, which is the behaviour we had anyway.
 */

import { logWarn, errMessage } from './log';
import { submitToIndexNow } from './indexnow';
import { SITE_URL } from '../../config/site';

function siteBase(): string {
  return (
    process.env.URL ??
    process.env.DEPLOY_PRIME_URL ??
    process.env.NEXT_PUBLIC_SITE_URL ??
    'https://gtavicenews.com'
  ).replace(/\/$/, '');
}

export async function revalidate(opts: { tags?: string[]; paths?: string[] }): Promise<void> {
  const secret = process.env.CRON_SECRET;
  if (!secret) return;

  try {
    const res = await fetch(`${siteBase()}/api/revalidate`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-cron-secret': secret },
      body: JSON.stringify(opts),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      await logWarn('publish', 'revalidation rejected', { status: res.status, ...opts });
    }
  } catch (err) {
    await logWarn('publish', 'revalidation call failed', { error: errMessage(err) });
  }
}

/**
 * Everything a newly published or revised article should expire.
 *
 * The IndexNow ping rides along here rather than in the publisher because
 * this is the one function every path that makes an article publicly
 * different already calls — first publish, revision, refresh. Announcing a
 * URL before the cache holding it has been expired would invite a crawler to
 * fetch the previous version, so the order matters: revalidate, then tell the
 * engines.
 */
export async function revalidateForArticle(locale: string, slug: string): Promise<void> {
  await revalidate({
    tags: ['feed', 'article'],
    paths: [`/${locale}`, `/${locale}/news`, `/${locale}/news/${slug}`],
  });

  await submitToIndexNow([
    `${SITE_URL}/${locale}/news/${slug}`,
    `${SITE_URL}/${locale}/news`,
    `${SITE_URL}/${locale}`,
  ]);
}
