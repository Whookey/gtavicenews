import OpenAI from 'openai';

const IMAGE_URL_PATTERN = /\.(jpg|jpeg|png|webp)(\?[^"'\s]*)?$/i;

// Gaming CDNs that use hotlink protection — avoid these in responses
const BLOCKED_DOMAINS = [
  'gamespot.com', 'gamerant.com', 'ign.com', 'eurogamer.net',
  'gamesradar.com', 'pcgamesn.com', 'kotaku.com', 'polygon.com',
  'screen_kubrick', 'futurecdn.net', 'static0.',
];

function isHotlinkBlocked(url: string): boolean {
  return BLOCKED_DOMAINS.some(d => url.includes(d));
}

/**
 * GTA / Vice City / Miami themed Unsplash pool.
 * All images: neon night city, luxury cars, Miami beach, dark urban, action.
 * Hotlink-friendly (Unsplash allows embedding with attribution).
 */
const UNSPLASH_POOL: Record<string, string[]> = {
  // Gameplay: sports cars, neon streets, night driving, action
  gameplay: [
    'https://images.unsplash.com/photo-1533929736458-ca588d08c8be?auto=format&fit=crop&w=1200&q=80', // neon city at night
    'https://images.unsplash.com/photo-1494976388531-d1058494cdd8?auto=format&fit=crop&w=1200&q=80', // sports car night
    'https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?auto=format&fit=crop&w=1200&q=80', // luxury car
    'https://images.unsplash.com/photo-1503892236801-a2c0698b5d0e?auto=format&fit=crop&w=1200&q=80', // night city driving
    'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&w=1200&q=80', // city blur night lights
    'https://images.unsplash.com/photo-1574879948818-cbe09139cb41?auto=format&fit=crop&w=1200&q=80', // car headlights night
    'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=1200&q=80', // city neon glow
  ],
  // News: Vice City / Miami vibes, neon signs, sunset
  news: [
    'https://images.unsplash.com/photo-1503891450247-ee5f8ec46dc3?auto=format&fit=crop&w=1200&q=80', // Miami neon night
    'https://images.unsplash.com/photo-1605117882932-f9e32b03fea9?auto=format&fit=crop&w=1200&q=80', // Miami beach sunset
    'https://images.unsplash.com/photo-1533929736458-ca588d08c8be?auto=format&fit=crop&w=1200&q=80', // neon city night
    'https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?auto=format&fit=crop&w=1200&q=80', // city skyline at night
    'https://images.unsplash.com/photo-1444723121867-7a241cacace9?auto=format&fit=crop&w=1200&q=80', // downtown night lights
    'https://images.unsplash.com/photo-1514890547357-a9ee288728e0?auto=format&fit=crop&w=1200&q=80', // neon street walk
    'https://images.unsplash.com/photo-1519501025264-65ba15a82390?auto=format&fit=crop&w=1200&q=80', // aerial night city
  ],
  // Leaks: dark, mysterious, digital underground
  leaks: [
    'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=1200&q=80', // dark code matrix
    'https://images.unsplash.com/photo-1563013544-824ae1b704d3?auto=format&fit=crop&w=1200&q=80', // dark terminal screen
    'https://images.unsplash.com/photo-1555066931-bf19f8fd1085?auto=format&fit=crop&w=1200&q=80', // dark code monitor
    'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1200&q=80', // dark digital network
    'https://images.unsplash.com/photo-1504639725590-34d0984388bd?auto=format&fit=crop&w=1200&q=80', // hacker dark room
    'https://images.unsplash.com/photo-1533929736458-ca588d08c8be?auto=format&fit=crop&w=1200&q=80', // neon night (mystery)
  ],
  // Characters: urban style, night, mysterious figures
  characters: [
    'https://images.unsplash.com/photo-1514890547357-a9ee288728e0?auto=format&fit=crop&w=1200&q=80', // neon street night
    'https://images.unsplash.com/photo-1503891450247-ee5f8ec46dc3?auto=format&fit=crop&w=1200&q=80', // Miami neon
    'https://images.unsplash.com/photo-1494976388531-d1058494cdd8?auto=format&fit=crop&w=1200&q=80', // car night
    'https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?auto=format&fit=crop&w=1200&q=80', // luxury car
    'https://images.unsplash.com/photo-1533929736458-ca588d08c8be?auto=format&fit=crop&w=1200&q=80', // neon city
  ],
  // Map: aerial city, Miami from above, city layout
  map: [
    'https://images.unsplash.com/photo-1519501025264-65ba15a82390?auto=format&fit=crop&w=1200&q=80', // aerial night city
    'https://images.unsplash.com/photo-1480714378408-67cf0d13bc1b?auto=format&fit=crop&w=1200&q=80', // aerial city day
    'https://images.unsplash.com/photo-1605117882932-f9e32b03fea9?auto=format&fit=crop&w=1200&q=80', // Miami beach aerial
    'https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?auto=format&fit=crop&w=1200&q=80', // city skyline
    'https://images.unsplash.com/photo-1444723121867-7a241cacace9?auto=format&fit=crop&w=1200&q=80', // downtown
  ],
  // Release: hype, countdown, night event
  release: [
    'https://images.unsplash.com/photo-1533929736458-ca588d08c8be?auto=format&fit=crop&w=1200&q=80', // neon city
    'https://images.unsplash.com/photo-1514890547357-a9ee288728e0?auto=format&fit=crop&w=1200&q=80', // neon street night
    'https://images.unsplash.com/photo-1444723121867-7a241cacace9?auto=format&fit=crop&w=1200&q=80', // downtown night
    'https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?auto=format&fit=crop&w=1200&q=80', // skyline night
    'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=1200&q=80', // city neon glow
  ],
  // Other: general GTA Vice City vibes
  other: [
    'https://images.unsplash.com/photo-1503891450247-ee5f8ec46dc3?auto=format&fit=crop&w=1200&q=80', // Miami neon
    'https://images.unsplash.com/photo-1494976388531-d1058494cdd8?auto=format&fit=crop&w=1200&q=80', // car night
    'https://images.unsplash.com/photo-1533929736458-ca588d08c8be?auto=format&fit=crop&w=1200&q=80', // neon city
    'https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?auto=format&fit=crop&w=1200&q=80', // luxury car
    'https://images.unsplash.com/photo-1605117882932-f9e32b03fea9?auto=format&fit=crop&w=1200&q=80', // Miami beach
  ],
};

let _poolIndex = 0;

function getPoolImage(category: string): string {
  const pool = UNSPLASH_POOL[category?.toLowerCase()] ?? UNSPLASH_POOL.other;
  const url = pool[_poolIndex % pool.length];
  _poolIndex++;
  return url;
}

function getOpenAI(): OpenAI {
  const key = process.env.OPENAI_API_KEY;
  if (!key) throw new Error('OPENAI_API_KEY not set');
  return new OpenAI({ apiKey: key });
}

export interface FoundImage {
  url: string;
  alt: string;
}

/**
 * Find a cover image for an article.
 * First tries AI web search (for hotlink-friendly URLs only),
 * then falls back to curated GTA-themed Unsplash pool.
 */
export async function findCoverImage(
  title: string,
  category: string,
  tags: string[],
): Promise<FoundImage> {
  // Always return something (never null) so articles always have an image
  const fallback: FoundImage = {
    url: getPoolImage(category),
    alt: `GTA ${category} - Vice City`,
  };

  const key = process.env.OPENAI_API_KEY;
  if (!key) return fallback;

  try {
    const openai = getOpenAI();
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-search-preview',
      // temperature NOT supported by gpt-4o-search-preview
      messages: [
        {
          role: 'system',
          content: `You are an image finder for a GTA gaming news website.
Find a cover image URL for the article.

ONLY return URLs from these allowed hotlink-friendly sources:
- images.unsplash.com
- upload.wikimedia.org
- media.rockstargames.com
- assets.rockstargames.com

NEVER return URLs from: gamespot.com, gamerant.com, ign.com, eurogamer.net,
gamesradar.com, pcgamesn.com, kotaku.com, polygon.com, futurecdn.net

Return ONLY valid JSON (no markdown, no explanation):
{"url":"https://images.unsplash.com/photo-XXXX.jpg","alt":"description"}

If you cannot find a valid URL from the allowed sources, return:
{"url":null,"alt":null}`,
        },
        {
          role: 'user',
          content: `Find a cover image for this GTA gaming article:
Title: "${title}"
Category: ${category}
Tags: ${tags.join(', ')}`,
        },
      ],
      max_tokens: 200,
    });

    const raw = completion.choices[0]?.message?.content ?? '';
    const result = parseImageResult(raw);

    if (
      result?.url &&
      IMAGE_URL_PATTERN.test(result.url) &&
      !isHotlinkBlocked(result.url)
    ) {
      return { url: result.url, alt: result.alt ?? fallback.alt };
    }
  } catch {
    // silently fall through to pool fallback
  }

  return fallback;
}

function parseImageResult(text: string): { url: string | null; alt: string | null } | null {
  try { return JSON.parse(text.trim()); } catch { /* */ }
  const match = text.match(/\{[\s\S]*?\}/);
  if (match) { try { return JSON.parse(match[0]); } catch { /* */ } }
  return null;
}
