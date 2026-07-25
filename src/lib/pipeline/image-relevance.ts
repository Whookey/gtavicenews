/**
 * Deterministic image relevance scoring — v1, no AI/vision dependency.
 *
 * Spec target weights are topic 40 / entity 25 / visual 20 / quality 15, but
 * "visual similarity to the article's subject" genuinely requires a vision
 * model, which is unavailable right now (GEMINI_API_KEY has 0 free-tier
 * quota). v1 interim weights below redistribute that budget into a
 * byte-exact "novelty" (reuse-avoidance) signal instead:
 *
 *   topicRelevance 45% / entityMatch 25% / novelty 15% / quality 15%
 *
 * When real vision scoring is unblocked, call scoreImageCandidateWithVision()
 * (stubbed below) and rebalance toward the spec weights — the ScoredImage
 * shape and content_images schema do not need to change.
 */

const STOPWORDS = new Set([
  'the', 'a', 'an', 'of', 'in', 'on', 'for', 'to', 'and', 'is', 'are', 'with',
  'gta', 'vi', '6', 'grand', 'theft', 'auto', 'news', 'update', 'latest',
  'this', 'that', 'from', 'by', 'at', 'as', 'it', 'its', 'be', 'was', 'were',
]);

function wordSet(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s]/gu, ' ')
      .split(/\s+/)
      .filter(w => w.length > 2 && !STOPWORDS.has(w)),
  );
}

/** Jaccard similarity between two word sets — same technique as publisher.ts's titleSimilarity(). */
function jaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let intersect = 0;
  for (const w of a) if (b.has(w)) intersect++;
  return intersect / (a.size + b.size - intersect);
}

/** Cheap proper-noun/entity heuristic: capitalized word sequences, deduped, lowercased for comparison. */
function extractEntities(text: string): Set<string> {
  const matches = text.match(/\b[A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)*\b/g) ?? [];
  return new Set(matches.map(m => m.toLowerCase()).filter(m => m.length > 2));
}

const IMAGE_URL_PATTERN = /\.(jpg|jpeg|png|webp|gif)(\?[^"'\s]*)?$/i;
const TRUSTED_DOMAINS = ['wikipedia.org', 'wikimedia.org', 'rockstargames.com'];
const DECENT_DOMAINS = ['unsplash.com'];
// Generic/placeholder/icon assets that CDNs serve instead of a real editorial
// image (e.g. IGN's ignimgs.com fallback icon) — these must never win purely
// on domain-trust or extension-match, since they're not actually about anything.
const PLACEHOLDER_FILENAME = /(red-dpad|placeholder|default[-_]?thumb|blank|1x1|no[-_]?image|fallback[-_]?icon)/i;

/** Pulls descriptive words out of an image URL's path/filename — CDN/CMS
 * image URLs are frequently SEO-slugged with the exact subject of the photo
 * (e.g. ".../GTA-6-Screenshots-Compared-to-Real-Life-Miami.jpg"), which is
 * often a stronger relevance signal than the short alt/title text. */
function urlSlugWords(url: string): string {
  try {
    const { pathname } = new URL(url);
    return pathname.replace(/\.[a-z0-9]+$/i, '').replace(/[/_-]+/g, ' ');
  } catch {
    return '';
  }
}

export interface ImageCandidate {
  url: string;
  title: string;
  sourceType: string;
  sourceDomain: string;
}

export interface ScoredImage extends ImageCandidate {
  score: number;
  contentHash: string;
  breakdown: {
    topicRelevance: number;
    entityMatch: number;
    novelty: number;
    quality: number;
  };
}

async function hashAndSizeOf(url: string): Promise<{ hash: string; contentLength: number }> {
  const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`fetch failed: ${res.status}`);
  const buf = await res.arrayBuffer();
  const digest = await crypto.subtle.digest('SHA-256', buf);
  const hash = Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('');
  return { hash, contentLength: buf.byteLength };
}

/**
 * Score a single image candidate against an article's text/keywords.
 * Fetches the image once (for hashing + size) — call sparingly, on a small
 * candidate shortlist (3-5), not on every possible image.
 */
export async function scoreImageCandidate(
  candidate: ImageCandidate,
  articleText: string,
  articleKeywords: string[],
  recentHashes: Set<string>,
): Promise<ScoredImage> {
  const candidateContext = `${candidate.title} ${urlSlugWords(candidate.url)}`;

  const articleWords = new Set([...wordSet(articleText), ...wordSet(articleKeywords.join(' '))]);
  const candidateWords = wordSet(candidateContext);
  const topicRelevance = jaccard(articleWords, candidateWords) * 100;

  const articleEntities = extractEntities(articleText);
  const candidateEntities = extractEntities(candidateContext);
  const entityMatch = jaccard(articleEntities, candidateEntities) * 100;

  let contentHash = '';
  let novelty = 50; // neutral default if the fetch fails
  let contentLength = 0;
  try {
    const { hash, contentLength: len } = await hashAndSizeOf(candidate.url);
    contentHash = hash;
    contentLength = len;
    novelty = recentHashes.has(hash) ? 0 : 100;
  } catch {
    // Unreachable image scores 0 on novelty/quality — publisher.ts's own
    // reachability check is the hard gate; this is a soft scoring signal.
    novelty = 0;
  }

  // A placeholder/icon asset (e.g. IGN's ignimgs.com fallback icon) must never
  // win on domain-trust or extension-match alone — it's not a photo of anything.
  // (File size is NOT a usable signal here — measured the real IGN placeholder
  // at 27KB vs. a genuine Wikipedia thumbnail at 2KB, the opposite of what a
  // size floor would assume.)
  const isPlaceholder = PLACEHOLDER_FILENAME.test(candidate.url);

  let quality = 0;
  if (!isPlaceholder) {
    if (IMAGE_URL_PATTERN.test(candidate.url)) quality += 40;
    if (TRUSTED_DOMAINS.some(d => candidate.sourceDomain.includes(d))) quality += 40;
    else if (DECENT_DOMAINS.some(d => candidate.sourceDomain.includes(d))) quality += 20;
    if (contentLength > 20_000) quality += 20;
  }

  const score =
    topicRelevance * 0.45 +
    entityMatch * 0.25 +
    novelty * 0.15 +
    quality * 0.15;

  return {
    ...candidate,
    score: Math.round(score * 100) / 100,
    contentHash,
    breakdown: {
      topicRelevance: Math.round(topicRelevance),
      entityMatch: Math.round(entityMatch),
      novelty: Math.round(novelty),
      quality: Math.round(quality),
    },
  };
}

// TODO(blocked on GEMINI_API_KEY quota): true vision-based relevance scoring
// — feed the image + article text to Gemini's vision understanding and ask
// "does this image visually depict this article's subject?" Same
// ImageCandidate -> ScoredImage signature, so call sites in publisher.ts
// won't need to change when this lands. Rebalance weights toward the spec's
// 40/25/20/15 (topic/entity/visual/quality) once this replaces `novelty`.
export async function scoreImageCandidateWithVision(
  _candidate: ImageCandidate,
  _articleText: string,
  _articleKeywords: string[],
  _recentHashes: Set<string>,
): Promise<ScoredImage> {
  throw new Error('Not implemented — blocked on working GEMINI_API_KEY (0 free-tier quota)');
}
