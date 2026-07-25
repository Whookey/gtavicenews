import { GoogleGenAI } from '@google/genai';

const IMAGE_URL_PATTERN = /\.(jpg|jpeg|png|webp|gif)(\?[^"'\s]*)?$/i;

const BLOCKED_DOMAINS = [
  'gamespot.com', 'gamerant.com', 'ign.com', 'ignimgs.com', 'eurogamer.net',
  'gamesradar.com', 'pcgamesn.com', 'kotaku.com', 'polygon.com',
  'screen_kubrick', 'futurecdn.net', 'static0.', 'digitalfoundry.net',
];

function isBlocked(url: string): boolean {
  return BLOCKED_DOMAINS.some(d => url.includes(d));
}

export interface FoundImage { url: string; alt: string }

// ── GTA Vice City themed fallback pool (hotlink-friendly Unsplash) ─────────
const POOL: Record<string, string[]> = {
  gameplay: [
    'https://images.unsplash.com/photo-1533929736458-ca588d08c8be?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1494976388531-d1058494cdd8?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1503892236801-a2c0698b5d0e?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1574879948818-cbe09139cb41?auto=format&fit=crop&w=1200&q=80',
  ],
  news: [
    'https://images.unsplash.com/photo-1503891450247-ee5f8ec46dc3?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1605117882932-f9e32b03fea9?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1533929736458-ca588d08c8be?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1444723121867-7a241cacace9?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1514890547357-a9ee288728e0?auto=format&fit=crop&w=1200&q=80',
  ],
  leaks: [
    'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1563013544-824ae1b704d3?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1555066931-bf19f8fd1085?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1200&q=80',
  ],
  characters: [
    'https://images.unsplash.com/photo-1514890547357-a9ee288728e0?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1503891450247-ee5f8ec46dc3?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1494976388531-d1058494cdd8?auto=format&fit=crop&w=1200&q=80',
  ],
  map: [
    'https://images.unsplash.com/photo-1519501025264-65ba15a82390?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1480714378408-67cf0d13bc1b?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1605117882932-f9e32b03fea9?auto=format&fit=crop&w=1200&q=80',
  ],
  release: [
    'https://images.unsplash.com/photo-1533929736458-ca588d08c8be?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1514890547357-a9ee288728e0?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1444723121867-7a241cacace9?auto=format&fit=crop&w=1200&q=80',
  ],
  other: [
    'https://images.unsplash.com/photo-1503891450247-ee5f8ec46dc3?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1494976388531-d1058494cdd8?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1533929736458-ca588d08c8be?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?auto=format&fit=crop&w=1200&q=80',
  ],
};

// Maps the pipeline's content-category taxonomy onto the (smaller) set of
// visually-themed pool buckets above — several categories share a look.
const CATEGORY_TO_POOL: Record<string, string> = {
  official_news: 'news', rumors: 'leaks', theories: 'leaks',
  gameplay_analysis: 'gameplay', locations: 'map', vehicles: 'gameplay',
  weapons: 'gameplay', rockstar_history: 'news', community: 'news',
  easter_eggs: 'leaks', opinion: 'other',
};

let _idx = 0;
function poolImage(cat: string, avoid: string[] = []): FoundImage {
  const key = cat?.toLowerCase();
  const pool = POOL[key] ?? POOL[CATEGORY_TO_POOL[key]] ?? POOL.other;
  // Prefer an image not used by recent articles; fall back to rotation.
  for (let i = 0; i < pool.length; i++) {
    const candidate = pool[(_idx + i) % pool.length];
    if (!avoid.includes(candidate)) {
      _idx += i + 1;
      return { url: candidate, alt: `GTA ${cat}` };
    }
  }
  const url = pool[_idx % pool.length];
  _idx++;
  return { url, alt: `GTA ${cat}` };
}

// ── Step 0: Pull the real editorial image straight off a cited source page ─
// Rockstar Newswire (and similar official pages) publish a genuine, on-topic
// screenshot/key-art as their og:image — using that beats any stock-photo or
// Wikipedia guess since it's the actual image the story is about.
async function fetchOgImage(pageUrl: string): Promise<FoundImage | null> {
  try {
    const response = await fetch(pageUrl, {
      headers: { 'User-Agent': 'GTAViceNews/1.0 (contact@gtavicenews.com)' },
      signal: AbortSignal.timeout(6000),
    });
    if (!response.ok) return null;

    const html = await response.text();
    const imgMatch =
      html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i) ??
      html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i);
    const imgUrl = imgMatch?.[1];
    if (!imgUrl || isBlocked(imgUrl)) return null;

    const titleMatch = html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i);
    return { url: imgUrl, alt: titleMatch?.[1] ?? new URL(pageUrl).hostname };
  } catch {
    return null;
  }
}

/**
 * Fetches og:image candidates from the article's own cited source pages.
 * Capped at 3 URLs to bound latency/requests per publish.
 */
export async function fetchSourceOgImages(sourceUrls: string[]): Promise<ImageSourceCandidate[]> {
  const results: ImageSourceCandidate[] = [];
  for (const pageUrl of sourceUrls.slice(0, 3)) {
    const img = await fetchOgImage(pageUrl);
    if (img) {
      let domain = 'unknown';
      try { domain = new URL(pageUrl).hostname; } catch { /* keep 'unknown' */ }
      results.push({ ...img, sourceType: 'source_article', sourceDomain: domain });
    }
  }
  return results;
}

// ── Step 1: Use Gemini to extract Wikipedia search term ────────────────────
async function getWikipediaTerm(title: string, bodyText: string): Promise<string | null> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return null;

  try {
    const ai = new GoogleGenAI({ apiKey: key });
    const response = await ai.models.generateContent({
      model: process.env.PIPELINE_MODEL ?? 'gemini-flash-latest',
      contents: `Article title: "${title}"\nContent snippet: "${bodyText.slice(0, 300)}"`,
      config: {
        systemInstruction: `You are an image search assistant for a GTA gaming site.
Given an article title and snippet, output the best English Wikipedia article title
that would have a relevant thumbnail image for this article.
Examples:
- GTA VI Miami map → {"wikipedia_title":"Miami","alt":"Miami city aerial view"}
- GTA Online sports car → {"wikipedia_title":"Sports car","alt":"sports car"}
- Vice City neon lights → {"wikipedia_title":"South Beach, Miami","alt":"Miami neon night"}
- Police pursuit GTA → {"wikipedia_title":"Police pursuit","alt":"police car pursuit"}
- GTA VI Lucia character → {"wikipedia_title":"Grand Theft Auto VI","alt":"GTA VI key art"}`,
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'OBJECT',
          properties: {
            wikipedia_title: { type: 'STRING' },
            alt: { type: 'STRING' },
          },
          required: ['wikipedia_title', 'alt'],
        },
        maxOutputTokens: 150,
        temperature: 0.1,
      },
    });

    const raw = (response.text ?? '').trim();
    const result = JSON.parse(raw) as { wikipedia_title?: string; alt?: string };
    return result.wikipedia_title ?? null;
  } catch {
    return null;
  }
}

// ── Step 2: Fetch thumbnail from Wikipedia REST API ───────────────────────
async function fetchWikipediaImage(term: string): Promise<FoundImage | null> {
  try {
    const encoded  = encodeURIComponent(term);
    const url      = `https://en.wikipedia.org/api/rest_v1/page/summary/${encoded}`;
    const response = await fetch(url, {
      headers: { 'User-Agent': 'GTAViceNews/1.0 (contact@gtavicenews.com)' },
      signal: AbortSignal.timeout(5000),
    });

    if (!response.ok) return null;
    const data = await response.json() as { thumbnail?: { source?: string }; title?: string };
    const imgUrl = data?.thumbnail?.source;

    if (!imgUrl || !IMAGE_URL_PATTERN.test(imgUrl) || isBlocked(imgUrl)) return null;
    return { url: imgUrl, alt: data.title ?? term };
  } catch {
    return null;
  }
}

/**
 * Find a cover image relevant to the article content.
 * Strategy:
 *   1. Ask Gemini for the best Wikipedia article to use as image source
 *   2. Fetch that Wikipedia page thumbnail (hotlink-friendly, Wikimedia CDN)
 *   3. If that fails, fall back to GTA-themed Unsplash pool
 */
export async function findCoverImage(
  title: string,
  category: string,
  tags: string[],
  bodyText = '',
  avoid: string[] = [],
): Promise<FoundImage> {
  const fallback = poolImage(category, avoid);

  try {
    // Step 1: Get Wikipedia search term from article context
    const wikiTerm = await getWikipediaTerm(title, bodyText || tags.join(' '));
    if (!wikiTerm) return fallback;

    // Step 2: Fetch Wikimedia thumbnail (always hotlink-friendly)
    const wikiImage = await fetchWikipediaImage(wikiTerm);
    if (wikiImage && !avoid.includes(wikiImage.url)) return wikiImage;

    // Try English Wikipedia with GTA prefix
    const gtaTerm   = `Grand Theft Auto ${title.split(' ').slice(-2).join(' ')}`;
    const gtaImage  = await fetchWikipediaImage(gtaTerm);
    if (gtaImage && !avoid.includes(gtaImage.url)) return gtaImage;

  } catch {
    // fall through to pool
  }

  return fallback;
}

export interface ImageSourceCandidate extends FoundImage {
  sourceType: 'wikipedia' | 'stock_pool' | 'source_article';
  sourceDomain: string;
}

/**
 * Like findCoverImage(), but returns every candidate considered (not just
 * the first hit) so callers can score and pick the best one instead of
 * accepting whichever source happened to respond first. Used by the
 * publisher's image-relevance scoring (src/lib/pipeline/image-relevance.ts).
 */
export async function findCoverImageCandidates(
  title: string,
  category: string,
  tags: string[],
  bodyText = '',
  avoid: string[] = [],
): Promise<ImageSourceCandidate[]> {
  const candidates: ImageSourceCandidate[] = [];

  try {
    const wikiTerm = await getWikipediaTerm(title, bodyText || tags.join(' '));
    if (wikiTerm) {
      const wikiImage = await fetchWikipediaImage(wikiTerm);
      if (wikiImage && !avoid.includes(wikiImage.url)) {
        candidates.push({ ...wikiImage, sourceType: 'wikipedia', sourceDomain: 'wikipedia.org' });
      }

      const gtaTerm = `Grand Theft Auto ${title.split(' ').slice(-2).join(' ')}`;
      const gtaImage = await fetchWikipediaImage(gtaTerm);
      if (gtaImage && !avoid.includes(gtaImage.url) && gtaImage.url !== candidates[0]?.url) {
        candidates.push({ ...gtaImage, sourceType: 'wikipedia', sourceDomain: 'wikipedia.org' });
      }
    }
  } catch {
    // fall through — pool fallback below still runs
  }

  const pool = poolImage(category, [...avoid, ...candidates.map(c => c.url)]);
  candidates.push({ ...pool, sourceType: 'stock_pool', sourceDomain: 'unsplash.com' });

  return candidates;
}
