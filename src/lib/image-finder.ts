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
// Every entry below was individually downloaded and visually verified (not
// picked by filename/keyword guessing) after a real irrelevant image — a
// person mowing a lawn, filed under "news" — got published and tweeted out
// publicly. Several entries were also dead links (404) despite scoring
// "quality" points in image-relevance.ts, and one ("characters") was a stock
// photo of someone studying for an exam. Never add an entry here without
// opening the actual image first.
//
// Keyed directly by the pipeline's real category taxonomy (schema.ts) so
// there's exactly one curated list per category — no separate indirection
// table to drift out of sync with it.
const POOL: Record<string, string[]> = {
  official_news: [
    'https://images.unsplash.com/photo-1503891450247-ee5f8ec46dc3?auto=format&fit=crop&w=1200&q=80', // LA palm trees at sunset
    'https://images.unsplash.com/photo-1652112428671-fceb3e666710?auto=format&fit=crop&w=1200&q=80', // Miami neon skyline, night
    'https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?auto=format&fit=crop&w=1200&q=80', // city skyline, dusk
    'https://images.unsplash.com/photo-1444723121867-7a241cacace9?auto=format&fit=crop&w=1200&q=80', // LA night skyline
    'https://images.unsplash.com/photo-1616824342645-8089e24058be?auto=format&fit=crop&w=1200&q=80', // "Miami Vice" neon sign
  ],
  rumors: [
    'https://images.unsplash.com/photo-1759927779154-f2d34c48fc52?auto=format&fit=crop&w=1200&q=80', // silhouette in dark alley
    'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=1200&q=80', // green code rain
    'https://images.unsplash.com/photo-1562884972-ea1e4ae7e848?auto=format&fit=crop&w=1200&q=80', // Ocean Drive, Miami, neon night
  ],
  leaks: [
    'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=1200&q=80', // green code rain
    'https://images.unsplash.com/photo-1555066931-bf19f8fd1085?auto=format&fit=crop&w=1200&q=80', // code on laptop screen
    'https://images.unsplash.com/photo-1759927779154-f2d34c48fc52?auto=format&fit=crop&w=1200&q=80', // silhouette in dark alley
  ],
  theories: [
    'https://images.unsplash.com/photo-1759927779154-f2d34c48fc52?auto=format&fit=crop&w=1200&q=80', // silhouette in dark alley
    'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=1200&q=80', // green code rain
    'https://images.unsplash.com/photo-1555066931-bf19f8fd1085?auto=format&fit=crop&w=1200&q=80', // code on laptop screen
  ],
  gameplay_analysis: [
    'https://images.unsplash.com/photo-1494976388531-d1058494cdd8?auto=format&fit=crop&w=1200&q=80', // Mustang, front-on
    'https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?auto=format&fit=crop&w=1200&q=80', // sports car, road
    'https://images.unsplash.com/photo-1675430428387-376cabac44dc?auto=format&fit=crop&w=1200&q=80', // police car, night motion blur
    'https://images.unsplash.com/photo-1636070759654-5c93bbca2862?auto=format&fit=crop&w=1200&q=80', // neon arcade room
    'https://images.unsplash.com/photo-1610561212775-b191f21b6998?auto=format&fit=crop&w=1200&q=80', // neon-lit game controller
  ],
  characters: [
    'https://images.unsplash.com/photo-1503891450247-ee5f8ec46dc3?auto=format&fit=crop&w=1200&q=80', // LA palm trees at sunset
    'https://images.unsplash.com/photo-1494976388531-d1058494cdd8?auto=format&fit=crop&w=1200&q=80', // Mustang, front-on
    'https://images.unsplash.com/photo-1616824342645-8089e24058be?auto=format&fit=crop&w=1200&q=80', // "Miami Vice" neon sign
  ],
  locations: [
    'https://images.unsplash.com/photo-1519501025264-65ba15a82390?auto=format&fit=crop&w=1200&q=80', // city street, cars, dusk
    'https://images.unsplash.com/photo-1480714378408-67cf0d13bc1b?auto=format&fit=crop&w=1200&q=80', // NYC skyline, sunrise
    'https://images.unsplash.com/photo-1562884972-ea1e4ae7e848?auto=format&fit=crop&w=1200&q=80', // Ocean Drive, Miami, neon night
    'https://images.unsplash.com/photo-1652112428671-fceb3e666710?auto=format&fit=crop&w=1200&q=80', // Miami neon skyline, night
  ],
  vehicles: [
    'https://images.unsplash.com/photo-1494976388531-d1058494cdd8?auto=format&fit=crop&w=1200&q=80', // Mustang, front-on
    'https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?auto=format&fit=crop&w=1200&q=80', // sports car, road
    'https://images.unsplash.com/photo-1675430428387-376cabac44dc?auto=format&fit=crop&w=1200&q=80', // police car, night motion blur
  ],
  weapons: [
    // Real firearm photography is avoided deliberately (ad-network brand
    // safety) — action/law-enforcement mood images stand in instead.
    'https://images.unsplash.com/photo-1675430428387-376cabac44dc?auto=format&fit=crop&w=1200&q=80', // police car, night motion blur
    'https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?auto=format&fit=crop&w=1200&q=80', // sports car, road
  ],
  rockstar_history: [
    'https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&w=1200&q=80', // retro consoles + Game Boy, neon-lit
    'https://images.unsplash.com/photo-1636070759654-5c93bbca2862?auto=format&fit=crop&w=1200&q=80', // neon arcade room
    'https://images.unsplash.com/photo-1550777006-9ee6c430227d?auto=format&fit=crop&w=1200&q=80', // vintage typewriter
  ],
  community: [
    'https://images.unsplash.com/photo-1636070759654-5c93bbca2862?auto=format&fit=crop&w=1200&q=80', // neon arcade room
    'https://images.unsplash.com/photo-1610561212775-b191f21b6998?auto=format&fit=crop&w=1200&q=80', // neon-lit game controller
    'https://images.unsplash.com/photo-1755436613066-066d20f6445a?auto=format&fit=crop&w=1200&q=80', // gaming desk setup
  ],
  guides: [
    'https://images.unsplash.com/photo-1755436613066-066d20f6445a?auto=format&fit=crop&w=1200&q=80', // gaming desk setup
    'https://images.unsplash.com/photo-1610561212775-b191f21b6998?auto=format&fit=crop&w=1200&q=80', // neon-lit game controller
    'https://images.unsplash.com/photo-1555066931-bf19f8fd1085?auto=format&fit=crop&w=1200&q=80', // code on laptop screen
  ],
  easter_eggs: [
    'https://images.unsplash.com/photo-1636070759654-5c93bbca2862?auto=format&fit=crop&w=1200&q=80', // neon arcade room
    'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=1200&q=80', // green code rain
    'https://images.unsplash.com/photo-1610561212775-b191f21b6998?auto=format&fit=crop&w=1200&q=80', // neon-lit game controller
  ],
  opinion: [
    'https://images.unsplash.com/photo-1550777006-9ee6c430227d?auto=format&fit=crop&w=1200&q=80', // vintage typewriter
    'https://images.unsplash.com/photo-1767474365536-ef81bfa24c8a?auto=format&fit=crop&w=1200&q=80', // vintage microphone
    'https://images.unsplash.com/photo-1759927779154-f2d34c48fc52?auto=format&fit=crop&w=1200&q=80', // silhouette in dark alley
  ],
  // Catch-all only for unrecognized/legacy category strings.
  other: [
    'https://images.unsplash.com/photo-1503891450247-ee5f8ec46dc3?auto=format&fit=crop&w=1200&q=80', // LA palm trees at sunset
    'https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?auto=format&fit=crop&w=1200&q=80', // sports car, road
    'https://images.unsplash.com/photo-1636070759654-5c93bbca2862?auto=format&fit=crop&w=1200&q=80', // neon arcade room
    'https://images.unsplash.com/photo-1610561212775-b191f21b6998?auto=format&fit=crop&w=1200&q=80', // neon-lit game controller
  ],
};

let _idx = 0;
function poolImage(cat: string, avoid: string[] = []): FoundImage {
  const key = cat?.toLowerCase();
  const pool = POOL[key] ?? POOL.other;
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

/**
 * Last-resort cover image when every scoring candidate fails outright (e.g.
 * network down) — reuses this same hand-verified pool rather than a second,
 * independently-curated list (that duplication is exactly how three bad/dead
 * images slipped into publisher.ts's old FALLBACK_IMAGES undetected).
 */
export function getRandomPoolImage(category: string): string {
  return poolImage(category).url;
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
