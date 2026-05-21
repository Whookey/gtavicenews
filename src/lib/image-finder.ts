import OpenAI from 'openai';

const IMAGE_URL_PATTERN = /\.(jpg|jpeg|png|webp)(\?[^"'\s]*)?$/i;

// Gaming CDNs that use hotlink protection — avoid these
const BLOCKED_DOMAINS = [
  'gamespot.com', 'gamerant.com', 'ign.com', 'eurogamer.net',
  'gamesradar.com', 'pcgamesn.com', 'kotaku.com', 'polygon.com',
  'screen_kubrick', 'futurecdn.net', 'static0.',
];

function isHotlinkBlocked(url: string): boolean {
  return BLOCKED_DOMAINS.some(d => url.includes(d));
}

// Curated Unsplash pool (hotlink friendly) per category
const UNSPLASH_POOL: Record<string, string[]> = {
  gameplay: [
    'https://images.unsplash.com/photo-1493711662062-fa541adb3fc8?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1612287230202-1ff1d85d1bdf?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1511512578047-dfb367046420?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1586182987320-4f17dcd4a596?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&w=1200&q=80',
  ],
  news: [
    'https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1480714378408-67cf0d13bc1b?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1605117882932-f9e32b03fea9?auto=format&fit=crop&w=1200&q=80',
  ],
  leaks: [
    'https://images.unsplash.com/photo-1514236203432-44fe5abb85f9?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1563013544-824ae1b704d3?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1555066931-bf19f8fd1085?auto=format&fit=crop&w=1200&q=80',
  ],
  characters: [
    'https://images.unsplash.com/photo-1604872441539-ef1db9b25f92?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1535303311164-664fc9ec6532?auto=format&fit=crop&w=1200&q=80',
  ],
  map: [
    'https://images.unsplash.com/photo-1480714378408-67cf0d13bc1b?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1519501025264-65ba15a82390?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1503891450247-ee5f8ec46dc3?auto=format&fit=crop&w=1200&q=80',
  ],
  release: [
    'https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1585771724684-38269d6639fd?auto=format&fit=crop&w=1200&q=80',
  ],
  other: [
    'https://images.unsplash.com/photo-1538648795929-05ed87dc9f4e?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=1200&q=80',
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
 * Find a cover image for an article using AI web search.
 * Falls back to curated Unsplash images if no valid URL is found.
 */
export async function findCoverImage(
  title: string,
  category: string,
  tags: string[],
): Promise<FoundImage | null> {
  const openai = getOpenAI();

  try {
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-search-preview',
      // temperature is NOT supported by gpt-4o-search-preview — omit it
      messages: [
        {
          role: 'system',
          content: `You are an image finder for a GTA gaming news website.
Find a high-quality cover image for the given article.

IMPORTANT: Only return image URLs from these allowed sources (hotlink-friendly):
- images.unsplash.com (preferred)
- upload.wikimedia.org
- cdn.cloudflare.steamstatic.com
- store.akamai.steamstatic.com
- media.rockstargames.com
- assets.rockstargames.com

Do NOT return URLs from: gamespot.com, gamerant.com, ign.com, eurogamer.net,
gamesradar.com, pcgamesn.com, kotaku.com, polygon.com, futurecdn.net

Return ONLY valid JSON: {"url":"https://images.unsplash.com/photo-xxx.jpg","alt":"description"}
The url must end in .jpg, .jpeg, .png, or .webp.
If no suitable allowed URL found, return: {"url":null,"alt":null}`,
        },
        {
          role: 'user',
          content: `Find a cover image for this GTA gaming article:
Title: "${title}"
Category: ${category}
Tags: ${tags.join(', ')}

Search for a relevant image from the allowed sources listed in your instructions.`,
        },
      ],
      max_tokens: 300,
    });

    const raw = completion.choices[0]?.message?.content ?? '';
    const result = parseImageResult(raw);

    if (result?.url && IMAGE_URL_PATTERN.test(result.url) && !isHotlinkBlocked(result.url)) {
      return { url: result.url, alt: result.alt ?? '' };
    }

    // AI didn't find a valid image → use curated Unsplash fallback
    return {
      url: getPoolImage(category),
      alt: `GTA ${category}`,
    };

  } catch (err) {
    console.error('[ImageFinder]', err);
    // Return fallback instead of null so articles always have an image
    return {
      url: getPoolImage(category),
      alt: `GTA ${category}`,
    };
  }
}

function parseImageResult(text: string): { url: string | null; alt: string | null } | null {
  try { return JSON.parse(text.trim()); } catch { /* */ }
  const match = text.match(/\{[\s\S]*?\}/);
  if (match) { try { return JSON.parse(match[0]); } catch { /* */ } }
  return null;
}
