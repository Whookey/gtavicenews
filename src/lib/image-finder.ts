import OpenAI from 'openai';

const IMAGE_URL_PATTERN = /\.(jpg|jpeg|png|webp|gif)(\?[^"'\s]*)?$/i;

const BLOCKED_DOMAINS = [
  'gamespot.com', 'gamerant.com', 'ign.com', 'eurogamer.net',
  'gamesradar.com', 'pcgamesn.com', 'kotaku.com', 'polygon.com',
  'screen_kubrick', 'futurecdn.net', 'static0.',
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

let _idx = 0;
function poolImage(cat: string): FoundImage {
  const pool = POOL[cat?.toLowerCase()] ?? POOL.other;
  const url  = pool[_idx % pool.length];
  _idx++;
  return { url, alt: `GTA ${cat}` };
}

// ── Step 1: Use gpt-4o to extract Wikipedia search term ───────────────────
async function getWikipediaTerm(title: string, bodyText: string): Promise<string | null> {
  const key = process.env.OPENAI_API_KEY;
  if (!key) return null;

  try {
    const openai = new OpenAI({ apiKey: key });
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o',
      response_format: { type: 'json_object' },
      temperature: 0.1,
      max_tokens: 150,
      messages: [
        {
          role: 'system',
          content: `You are an image search assistant for a GTA gaming site.
Given an article title and snippet, output the best Wikipedia article title
that would have a relevant thumbnail image for this article.
Return ONLY valid JSON: {"wikipedia_title":"Article Title Here","alt":"short image description"}
Examples:
- GTA VI Miami map → {"wikipedia_title":"Miami","alt":"Miami city aerial view"}
- GTA Online sports car → {"wikipedia_title":"Sports car","alt":"sports car"}
- Vice City neon lights → {"wikipedia_title":"South Beach, Miami","alt":"Miami neon night"}
- Police pursuit GTA → {"wikipedia_title":"Police pursuit","alt":"police car pursuit"}
- GTA VI Lucia character → {"wikipedia_title":"Grand Theft Auto VI","alt":"GTA VI key art"}`,
        },
        {
          role: 'user',
          content: `Article title: "${title}"\nContent snippet: "${bodyText.slice(0, 300)}"`,
        },
      ],
    });

    const raw = completion.choices[0]?.message?.content ?? '';
    const result = JSON.parse(raw.trim()) as { wikipedia_title?: string; alt?: string };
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
 *   1. Ask gpt-4o for the best Wikipedia article to use as image source
 *   2. Fetch that Wikipedia page thumbnail (hotlink-friendly, Wikimedia CDN)
 *   3. If that fails, fall back to GTA-themed Unsplash pool
 */
export async function findCoverImage(
  title: string,
  category: string,
  tags: string[],
  bodyText = '',
): Promise<FoundImage> {
  const fallback = poolImage(category);

  try {
    // Step 1: Get Wikipedia search term from article context
    const wikiTerm = await getWikipediaTerm(title, bodyText || tags.join(' '));
    if (!wikiTerm) return fallback;

    // Step 2: Fetch Wikimedia thumbnail (always hotlink-friendly)
    const wikiImage = await fetchWikipediaImage(wikiTerm);
    if (wikiImage) return wikiImage;

    // Try English Wikipedia with GTA prefix
    const gtaTerm   = `Grand Theft Auto ${title.split(' ').slice(-2).join(' ')}`;
    const gtaImage  = await fetchWikipediaImage(gtaTerm);
    if (gtaImage) return gtaImage;

  } catch {
    // fall through to pool
  }

  return fallback;
}
