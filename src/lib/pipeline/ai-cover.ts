/**
 * AI-generated cover images — one per story, shared across all 4 locale
 * variants. Uses Gemini 2.5 Flash Image ("Nano Banana"): cheapest model that
 * still supports synchronous, per-request generation ($0.039/image at the
 * time this was written — the only cheaper option, Imagen 4 Fast, is being
 * shut down by Google on 2026-08-17, and Gemini's own Batch/Flex discount
 * tiers require async job submission that doesn't fit a synchronous publish
 * step).
 *
 * Deliberately prompted for original stylized art (synthwave/neon Miami
 * aesthetic) rather than "a screenshot of GTA VI" — this is a fan news site,
 * not Rockstar, so we don't want the model attempting to reproduce actual
 * copyrighted character likenesses, logos, or game UI.
 */

import { GoogleGenAI } from '@google/genai';
import { createAdminClient } from '../supabase/admin';
import { withRetry } from './gemini-retry';
import type { GameKey } from './game-config';

const MODEL = 'gemini-2.5-flash-image';

const GAME_ERA: Record<GameKey, string> = {
  gta6: 'modern-day Vice City, neon-drenched Miami-inspired skyline',
  gta_online: 'modern-day Los Santos, sun-bleached California crime scene',
  gta5: 'modern-day Los Santos, sun-bleached California crime scene',
  gta4: 'gritty 2008-era Liberty City, overcast urban grime',
  gta_sa: 'mid-90s San Andreas, West Coast hip-hop era',
  gta_vc: '1980s Vice City, synthwave Miami neon',
  gta3: 'gritty late-90s Liberty City',
  gta_series: 'the Grand Theft Auto universe',
};

function buildPrompt(title: string, summary: string, category: string, gameKey: GameKey): string {
  const era = GAME_ERA[gameKey] ?? GAME_ERA.gta_series;
  return `Create an original stylized editorial illustration for a gaming news article.
Article headline: "${title}"
Article summary: "${summary}"
Category: ${category}
Setting/era: ${era}

Style: moody synthwave neon-noir illustration, cinematic lighting, high contrast,
magenta/cyan/orange color grading, suitable as a news website cover image.
Depict the general scene, mood, vehicle, or location implied by the headline
(e.g. a car, a cityscape, a chase, a skyline) using ORIGINAL character designs.
Do not depict real people, real celebrities, or any specific copyrighted video
game character, logo, or exact UI. No text or logos rendered in the image.`;
}

let cachedClient: GoogleGenAI | null | undefined;

function getClient(): GoogleGenAI | null {
  if (cachedClient !== undefined) return cachedClient;
  const key = process.env.GEMINI_API_KEY;
  cachedClient = key ? new GoogleGenAI({ apiKey: key }) : null;
  return cachedClient;
}

export interface AICoverResult {
  url: string;
  alt: string;
}

export async function generateAICoverImage(article: {
  title: string;
  summary: string;
  category: string;
  gameKey: GameKey;
}): Promise<AICoverResult | null> {
  const ai = getClient();
  if (!ai) return null;

  try {
    const prompt = buildPrompt(article.title, article.summary, article.category, article.gameKey);
    const response = await withRetry(
      () => ai.models.generateContent({ model: MODEL, contents: prompt }),
      `ai-cover("${article.title}")`,
    );

    const parts = response.candidates?.[0]?.content?.parts ?? [];
    const imagePart = parts.find(p => p.inlineData?.data);
    if (!imagePart?.inlineData?.data) {
      console.warn(`[AICover] No image data returned for "${article.title}"`);
      return null;
    }

    const mimeType = imagePart.inlineData.mimeType || 'image/png';
    const ext = mimeType.includes('png') ? 'png' : mimeType.includes('webp') ? 'webp' : 'jpg';
    const buffer = Buffer.from(imagePart.inlineData.data, 'base64');

    const sb = createAdminClient();
    const path = `ai-covers/${crypto.randomUUID()}.${ext}`;
    const { error } = await sb.storage.from('content').upload(path, buffer, {
      contentType: mimeType,
      cacheControl: '31536000',
    });
    if (error) {
      console.error(`[AICover] Storage upload failed for "${article.title}":`, error.message);
      return null;
    }

    const { data: { publicUrl } } = sb.storage.from('content').getPublicUrl(path);
    return { url: publicUrl, alt: article.title };
  } catch (err) {
    console.error(`[AICover] Generation failed for "${article.title}":`, err instanceof Error ? err.message : err);
    return null;
  }
}
