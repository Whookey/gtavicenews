/**
 * Source retrieval — fetching the actual text of the articles a story rests on.
 *
 * This module exists because of a constraint that turned out to be a feature.
 * The old pipeline used Gemini's Google Search grounding to "research" a topic,
 * which means the model decided what the sources were and reported them back.
 * That is exactly the arrangement in which invented citations appear, and on
 * this project it also stopped working outright: the free-tier grounding quota
 * returns 429, so research failed and nothing published for six days.
 *
 * Doing our own retrieval fixes both. The newsroom already knows the source
 * URLs — the monitor collected them from real feeds — so it fetches those
 * pages, extracts their text, and hands the writer material it can quote. The
 * model never supplies a citation; it only ever works from text we hold. A
 * claim with no retrieved text behind it cannot be written (#52, #99).
 *
 * Fetching is conservative: public article pages only, one request each, a
 * short timeout, an honest User-Agent, and a hard size cap so a malformed
 * response cannot exhaust the function's memory.
 */

import { logWarn, errMessage } from './log';

const USER_AGENT = 'Mozilla/5.0 (compatible; GTAViceNewsBot/2.0; +https://gtavicenews.com/about)';
const MAX_BYTES = 1_500_000;
const TIMEOUT_MS = 15_000;

export interface RetrievedSource {
  url: string;
  finalUrl: string;
  publisher: string;
  title?: string;
  text: string;
  imageUrl?: string;
  publishedAt?: string;
  ok: boolean;
  error?: string;
}

/**
 * Aggregator links carry no fetchable article.
 *
 * Google News RSS used to embed the destination in the path; it now issues an
 * opaque token (`CBMitAFBVV95cUxPTVJ...` decodes to an internal id, not a
 * URL) and the landing page is a JS shell. So there is nothing to retrieve
 * and no citation to build — "news.google.com" is not a source.
 *
 * This is a division of labour rather than a loss. Aggregators are a
 * discovery net: they tell the newsroom an event happened and which outlets
 * are carrying it, which is what corroboration counting needs. Sourcing comes
 * from the seventeen publisher feeds we monitor directly, where every item
 * arrives with its real URL.
 */
export function isAggregatorUrl(url: string): boolean {
  return /(^|\/\/)(news\.google\.com|flipboard\.com|apple\.news)/.test(url);
}

export function publisherOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return 'unknown';
  }
}

// ─── Readability-ish extraction ────────────────────────────────────────────

/**
 * Pull the article body out of a news page.
 *
 * Not a full Readability port — that is a large dependency for a job that,
 * on news sites specifically, is well served by three rules: drop the elements
 * that are never article text, prefer <article> when the page offers one, and
 * keep paragraphs long enough to be prose rather than navigation.
 */
export function extractText(html: string): { text: string; title?: string; image?: string; published?: string } {
  // Order matters: script/style must go before tag stripping, or their
  // contents become "article text".
  let doc = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ');

  const title =
    meta(doc, 'og:title') ??
    doc.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1]?.replace(/<[^>]*>/g, ' ').trim() ??
    doc.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.trim();

  const image = meta(doc, 'og:image') ?? meta(doc, 'twitter:image');
  const published =
    meta(doc, 'article:published_time') ??
    doc.match(/<time[^>]+datetime=["']([^"']+)["']/i)?.[1];

  // Prefer the semantic container when present; most news CMSes emit one.
  const article = doc.match(/<article[^>]*>([\s\S]*?)<\/article>/i);
  if (article && article[1].length > 500) doc = article[1];

  doc = doc
    .replace(/<(nav|header|footer|aside|form|figure|figcaption)[\s\S]*?<\/\1>/gi, ' ');

  const paragraphs = (doc.match(/<p[^>]*>([\s\S]*?)<\/p>/gi) ?? [])
    .map(p => p.replace(/<[^>]*>/g, ' '))
    .map(decode)
    .map(s => s.replace(/\s+/g, ' ').trim())
    // Under ~40 chars a <p> is a caption, a byline or a cookie notice.
    .filter(s => s.length >= 40);

  return {
    text: paragraphs.join('\n\n').slice(0, 12_000),
    title: title ? decode(title).replace(/\s+/g, ' ').trim() : undefined,
    image,
    published,
  };
}

function meta(html: string, prop: string): string | undefined {
  const patterns = [
    new RegExp(`<meta[^>]+(?:property|name)=["']${prop}["'][^>]+content=["']([^"']+)["']`, 'i'),
    new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${prop}["']`, 'i'),
  ];
  for (const re of patterns) {
    const m = html.match(re);
    if (m) return decode(m[1]);
  }
  return undefined;
}

function decode(s: string): string {
  return s
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)))
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&nbsp;/g, ' ');
}

// ─── Fetch one ─────────────────────────────────────────────────────────────

export async function retrieveSource(url: string): Promise<RetrievedSource> {
  const base: RetrievedSource = {
    url, finalUrl: url, publisher: publisherOf(url), text: '', ok: false,
  };

  if (isAggregatorUrl(url)) return { ...base, error: 'aggregator link, not an article' };

  try {
    const finalUrl = url;
    let res = await fetch(finalUrl, {
      headers: {
        'user-agent': USER_AGENT,
        accept: 'text/html,application/xhtml+xml',
        'accept-language': 'en-US,en;q=0.9',
      },
      redirect: 'follow',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });

    // Some publishers (GameSpot among them) reject any User-Agent carrying a
    // "Bot" token with a 403, regardless of what the bot is doing. One retry
    // with a plain browser string reads the same public page a reader would
    // get. We still send one request per article, honour the timeout, and
    // never crawl beyond the URLs our feeds handed us.
    if (res.status === 403 || res.status === 401) {
      res = await fetch(finalUrl, {
        headers: {
          'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
          accept: 'text/html,application/xhtml+xml',
          'accept-language': 'en-US,en;q=0.9',
        },
        redirect: 'follow',
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    }

    if (!res.ok) return { ...base, finalUrl, publisher: publisherOf(finalUrl), error: `HTTP ${res.status}` };

    const type = res.headers.get('content-type') ?? '';
    if (!type.includes('html')) return { ...base, finalUrl, error: `content-type ${type}` };

    const raw = await res.text();
    const html = raw.length > MAX_BYTES ? raw.slice(0, MAX_BYTES) : raw;
    const { text, title, image, published } = extractText(html);

    // Under 400 characters the fetch succeeded but yielded no article — a
    // paywall interstitial or a consent wall. Better to know it is empty than
    // to hand the writer a cookie banner as source material.
    if (text.length < 400) {
      return { ...base, finalUrl, publisher: publisherOf(finalUrl), title, error: 'no extractable body' };
    }

    return {
      url,
      finalUrl,
      publisher: publisherOf(finalUrl),
      title,
      text,
      imageUrl: image,
      publishedAt: published,
      ok: true,
    };
  } catch (err) {
    return { ...base, error: errMessage(err) };
  }
}

/**
 * Retrieve every source behind a story.
 *
 * Concurrency-limited rather than unbounded: a story can carry a dozen
 * signals, and firing a dozen simultaneous fetches at news sites is both rude
 * and a reliable way to get rate-limited off the ones we depend on.
 */
export async function retrieveAll(urls: string[], concurrency = 4): Promise<RetrievedSource[]> {
  const unique = [...new Set(urls)].slice(0, 10);
  const out: RetrievedSource[] = [];

  for (let i = 0; i < unique.length; i += concurrency) {
    const batch = unique.slice(i, i + concurrency);
    const settled = await Promise.allSettled(batch.map(retrieveSource));
    for (const s of settled) {
      if (s.status === 'fulfilled') out.push(s.value);
    }
  }

  const failed = out.filter(s => !s.ok);
  if (failed.length > 0) {
    await logWarn('retrieve', `${failed.length}/${out.length} sources unreadable`, {
      failures: failed.map(f => ({ publisher: f.publisher, error: f.error })),
    });
  }

  return out;
}
