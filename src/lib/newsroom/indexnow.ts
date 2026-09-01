/**
 * IndexNow — tell search engines a URL changed, instead of waiting to be asked.
 *
 * Worth having for a news site specifically. A crawler's own schedule decides
 * when it revisits, and for a domain with little authority that can be days;
 * for a story about a game everyone is covering, being indexed on day three
 * is being indexed after the traffic has gone. IndexNow is a push: Bing,
 * Yandex, Seznam and Naver accept the ping and share it between themselves.
 *
 * Google does not participate. It is not a replacement for the news sitemap,
 * which is what Google reads — the two cover different engines and both are
 * cheap, so the site does both.
 *
 * The protocol is deliberately trivial: prove you control the host by serving
 * a file named after your key, then POST URLs. There is no account, no quota
 * worth worrying about, and no secret — the key is public by design, which is
 * why it lives in `public/` and in a NEXT_PUBLIC_ variable rather than being
 * treated as a credential.
 *
 * Failure here is never allowed to matter. A submission that does not go
 * through costs nothing but a slower crawl, so every error is logged and
 * swallowed; an article must never fail to publish because a search engine
 * was briefly unreachable.
 */

import { SITE_URL } from '../../config/site';
import { logInfo, logWarn } from './log';

const ENDPOINT = 'https://api.indexnow.org/indexnow';

/** Engines accept at most 10,000 URLs per submission. */
const MAX_URLS = 10_000;

function config(): { key: string; host: string } | null {
  const key = process.env.INDEXNOW_KEY;
  if (!key) return null;
  try {
    return { key, host: new URL(SITE_URL).host };
  } catch {
    return null;
  }
}

/**
 * Submit URLs for recrawl.
 *
 * @returns true when the ping was accepted, false when it was skipped or
 *          rejected. Callers are expected to ignore the result.
 */
export async function submitToIndexNow(urls: string[]): Promise<boolean> {
  const cfg = config();
  if (!cfg) return false;

  // Only our own URLs: submitting a host you do not control is what gets a
  // key banned, and a bug upstream could easily hand us a source's URL.
  const urlList = [...new Set(urls)]
    .filter(u => {
      try {
        return new URL(u).host === cfg.host;
      } catch {
        return false;
      }
    })
    .slice(0, MAX_URLS);

  if (urlList.length === 0) return false;

  try {
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'content-type': 'application/json; charset=utf-8' },
      body: JSON.stringify({
        host: cfg.host,
        key: cfg.key,
        keyLocation: `${SITE_URL}/${cfg.key}.txt`,
        urlList,
      }),
      signal: AbortSignal.timeout(15_000),
    });

    // 200 accepted, 202 accepted but key still being validated. Both are fine.
    if (res.status === 200 || res.status === 202) {
      await logInfo('publish', 'submitted to IndexNow', { count: urlList.length });
      return true;
    }

    await logWarn('publish', 'IndexNow rejected the submission', {
      status: res.status,
      count: urlList.length,
    });
    return false;
  } catch (err) {
    await logWarn('publish', 'IndexNow submission failed', {
      error: err instanceof Error ? err.message : 'unknown',
    });
    return false;
  }
}
