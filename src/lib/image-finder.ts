import OpenAI from 'openai';

const IMAGE_URL_PATTERN = /\.(jpg|jpeg|png|webp)(\?[^"'\s]*)?$/i;

function getOpenAI(): OpenAI {
  const key = process.env.OPENAI_API_KEY;
  if (!key) throw new Error('OPENAI_API_KEY not set');
  return new OpenAI({ apiKey: key });
}

export interface FoundImage {
  url: string;
  alt: string;
}

export async function findCoverImage(
  title: string,
  category: string,
  tags: string[],
): Promise<FoundImage | null> {
  const openai = getOpenAI();

  try {
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-search-preview',
      messages: [
        {
          role: 'system',
          content: `You are an image finder for a GTA VI gaming news website.
Search the web for a high-quality cover image relevant to the given article.
Return ONLY valid JSON: {"url":"https://direct-image-url.jpg","alt":"image description"}
Rules:
- url must be a direct image link ending in .jpg, .jpeg, .png, or .webp
- Prefer images from IGN, GameSpot, Eurogamer, PCGamesN, or Rockstar Games
- The image must be relevant to the article topic
- If no suitable direct image URL is found, return: {"url":null,"alt":null}`,
        },
        {
          role: 'user',
          content: `Find a cover image for this GTA VI news article:
Title: "${title}"
Category: ${category}
Tags: ${tags.join(', ')}

Search gaming news sites for this article or related coverage and return the main image URL as JSON.`,
        },
      ],
      temperature: 0.1,
      max_tokens: 250,
    });

    const raw = completion.choices[0]?.message?.content ?? '';
    const result = parseImageResult(raw);
    if (!result?.url || !IMAGE_URL_PATTERN.test(result.url)) return null;
    return { url: result.url, alt: result.alt ?? '' };
  } catch (err) {
    console.error('[ImageFinder]', err);
    return null;
  }
}

function parseImageResult(text: string): { url: string | null; alt: string | null } | null {
  try { return JSON.parse(text.trim()); } catch { /* */ }
  const match = text.match(/\{[\s\S]*?\}/);
  if (match) { try { return JSON.parse(match[0]); } catch { /* */ } }
  return null;
}
