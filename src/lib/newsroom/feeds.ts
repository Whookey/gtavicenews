/**
 * Feed parsing — RSS 2.0, Atom, YouTube's Atom variant, Steam's news JSON.
 *
 * Hand-written rather than pulled from npm on purpose. The whole job is
 * "pull a flat list of {id,title,url,date,summary} out of four well-known
 * shapes"; a general XML parser is 100kB of dependency to do it, and this
 * code runs inside a Netlify function where bundle size is latency.
 *
 * It is a tolerant scanner, not a validating parser: real feeds in the wild
 * carry unescaped ampersands, stray CDATA and mismatched namespaces, and the
 * correct response to all of that is to skip the item, not throw the batch
 * away.
 */

export interface FeedItem {
  /** Stable per-source identity. Feed guid when present, else the URL. */
  externalId: string;
  title: string;
  url: string;
  summary?: string;
  author?: string;
  imageUrl?: string;
  publishedAt?: string;
}

// ─── Entity + CDATA handling ───────────────────────────────────────────────

const NAMED: Record<string, string> = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ',
  ldquo: '“', rdquo: '”', lsquo: '‘', rsquo: '’', hellip: '…',
  mdash: '—', ndash: '–', eacute: 'é', egrave: 'è', uuml: 'ü',
  ouml: 'ö', auml: 'ä', szlig: 'ß', ntilde: 'ñ', iacute: 'í',
  oacute: 'ó', aacute: 'á', uacute: 'ú', ccedil: 'ç',
};

/**
 * Unwrap CDATA *before* anything strips tags.
 *
 * Order matters and it is not obvious: `<![CDATA[Some Headline]]>` contains no
 * `>` until its very end, so a naive `/<[^>]*>/` tag-strip matches the entire
 * section — headline included — and replaces it with a space. That silently
 * emptied the title of every CDATA-wrapping feed (IGN and GamesRadar, 70 items
 * a sweep) and the items were dropped as untitled.
 */
function unwrapCdata(s: string): string {
  return s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1');
}

export function decodeEntities(s: string): string {
  return unwrapCdata(s)
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => safeCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => safeCodePoint(parseInt(d, 10)))
    .replace(/&([a-zA-Z][a-zA-Z0-9]*);/g, (m, n) => NAMED[n] ?? m)
    .trim();
}

function safeCodePoint(n: number): string {
  // Feeds do emit out-of-range numeric entities; String.fromCodePoint throws
  // on those, which would lose an otherwise fine item.
  return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '';
}

function stripTags(s: string): string {
  return decodeEntities(unwrapCdata(s).replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
}

/** First match of any of the given tags, inner text returned raw. */
function tag(block: string, ...names: string[]): string | undefined {
  for (const name of names) {
    const m = block.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'i'));
    if (m) return m[1];
  }
  return undefined;
}

function attr(block: string, tagName: string, attrName: string): string | undefined {
  const m = block.match(new RegExp(`<${tagName}\\b[^>]*\\b${attrName}=["']([^"']+)["']`, 'i'));
  return m?.[1];
}

function blocks(xml: string, name: string): string[] {
  return xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>[\\s\\S]*?</${name}>`, 'gi')) ?? [];
}

function toISO(raw?: string): string | undefined {
  if (!raw) return undefined;
  const t = Date.parse(decodeEntities(raw));
  if (Number.isNaN(t)) return undefined;
  // A feed dated in the future is a publisher clock error, not a scoop.
  // Clamp rather than drop, so the item still gets considered.
  return new Date(Math.min(t, Date.now())).toISOString();
}

// ─── RSS 2.0 ───────────────────────────────────────────────────────────────

function parseRss(xml: string): FeedItem[] {
  return blocks(xml, 'item').flatMap<FeedItem>(b => {
    const link = decodeEntities(tag(b, 'link') ?? '');
    const guid = decodeEntities(tag(b, 'guid') ?? '');
    const title = stripTags(tag(b, 'title') ?? '');
    const url = /^https?:\/\//.test(link) ? link : /^https?:\/\//.test(guid) ? guid : '';
    if (!title || !url) return [];

    const summary = stripTags(tag(b, 'description', 'content:encoded', 'summary') ?? '').slice(0, 1200);
    const image =
      attr(b, 'media:content', 'url') ??
      attr(b, 'media:thumbnail', 'url') ??
      attr(b, 'enclosure', 'url');

    return [{
      externalId: guid || url,
      title,
      url,
      summary: summary || undefined,
      author: stripTags(tag(b, 'dc:creator', 'author') ?? '') || undefined,
      imageUrl: image && /^https?:\/\//.test(image) ? image : undefined,
      publishedAt: toISO(tag(b, 'pubDate', 'dc:date', 'published')),
    }];
  });
}

// ─── Atom (incl. YouTube) ──────────────────────────────────────────────────

function parseAtom(xml: string): FeedItem[] {
  return blocks(xml, 'entry').flatMap<FeedItem>(b => {
    const title = stripTags(tag(b, 'title') ?? '');
    // Atom puts the URL in an attribute, and YouTube emits several <link>s;
    // the alternate/text-html one is the human page.
    const link =
      b.match(/<link[^>]*rel=["']alternate["'][^>]*href=["']([^"']+)["']/i)?.[1] ??
      attr(b, 'link', 'href') ?? '';
    if (!title || !/^https?:\/\//.test(link)) return [];

    const id = decodeEntities(tag(b, 'id') ?? '') || link;
    const summary = stripTags(tag(b, 'summary', 'content', 'media:description') ?? '').slice(0, 1200);

    return [{
      externalId: id,
      title,
      url: link,
      summary: summary || undefined,
      author: stripTags(tag(tag(b, 'author') ?? '', 'name') ?? '') || undefined,
      imageUrl: attr(b, 'media:thumbnail', 'url'),
      publishedAt: toISO(tag(b, 'published', 'updated')),
    }];
  });
}

// ─── Steam news JSON ───────────────────────────────────────────────────────

interface SteamNewsItem {
  gid?: string; title?: string; url?: string; author?: string;
  contents?: string; date?: number; feedlabel?: string;
}

function parseSteam(text: string): FeedItem[] {
  const json = JSON.parse(text) as { appnews?: { newsitems?: SteamNewsItem[] } };
  return (json.appnews?.newsitems ?? []).flatMap<FeedItem>(n => {
    if (!n.title || !n.url) return [];
    return [{
      externalId: n.gid ?? n.url,
      title: stripTags(n.title),
      url: n.url,
      summary: n.contents ? stripTags(n.contents).slice(0, 1200) : undefined,
      author: n.author || n.feedlabel || undefined,
      // Steam dates are seconds, not milliseconds.
      publishedAt: n.date ? new Date(n.date * 1000).toISOString() : undefined,
    }];
  });
}

// ─── Reddit listing JSON ───────────────────────────────────────────────────

interface RedditChild { data?: { id?: string; title?: string; permalink?: string; selftext?: string; author?: string; created_utc?: number; url?: string } }

function parseReddit(text: string): FeedItem[] {
  const json = JSON.parse(text) as { data?: { children?: RedditChild[] } };
  return (json.data?.children ?? []).flatMap<FeedItem>(c => {
    const d = c.data;
    if (!d?.title || !d.permalink) return [];
    return [{
      externalId: d.id ?? d.permalink,
      title: stripTags(d.title),
      url: `https://www.reddit.com${d.permalink}`,
      summary: d.selftext ? stripTags(d.selftext).slice(0, 1200) : undefined,
      author: d.author,
      publishedAt: d.created_utc ? new Date(d.created_utc * 1000).toISOString() : undefined,
    }];
  });
}

// ─── Dispatch ──────────────────────────────────────────────────────────────

export type FeedKind = 'rss' | 'atom' | 'json' | 'youtube_rss' | 'reddit_json' | 'steam_news' | 'html';

export function parseFeed(kind: FeedKind, body: string): FeedItem[] {
  switch (kind) {
    case 'steam_news':  return parseSteam(body);
    case 'reddit_json': return parseReddit(body);
    case 'youtube_rss':
    case 'atom':        return parseAtom(body);
    case 'rss': {
      // Feeds mislabel themselves constantly. Trust the payload, not the
      // registry: several "rss" endpoints in our own source list are Atom.
      const items = parseRss(body);
      return items.length > 0 ? items : parseAtom(body);
    }
    default: {
      const rss = parseRss(body);
      return rss.length > 0 ? rss : parseAtom(body);
    }
  }
}

/**
 * Google News wraps every link in a redirector and suffixes the publisher
 * onto the headline (" - Eurogamer"). Both need undoing before the item is
 * scored, or every aggregated story looks like it came from Google.
 */
export function normalizeGoogleNews(item: FeedItem): FeedItem {
  const dash = item.title.lastIndexOf(' - ');
  const publisher = dash > 20 ? item.title.slice(dash + 3).trim() : undefined;
  return {
    ...item,
    title: dash > 20 ? item.title.slice(0, dash).trim() : item.title,
    author: item.author ?? publisher,
  };
}
