/**
 * Two-phase Gemini research pipeline (free tier via Google AI Studio).
 *
 * Phase A — research: Gemini with the built-in Google Search grounding tool
 *   gathers and verifies facts, producing a research digest with sources.
 * Phase B — write: Gemini with responseSchema (structured JSON output)
 *   turns the digest into original articles in 4 locales (en, tr, es, de).
 *
 * Note: Gemini does not allow tools (Google Search) and responseSchema in the
 * same call, which is exactly why this pipeline is split into two calls.
 *
 * Models configurable via env:
 *   PIPELINE_SEARCH_MODEL (default: gemini-flash-latest)
 *   PIPELINE_MODEL        (default: gemini-flash-latest — the writer model)
 */

import { GoogleGenAI } from '@google/genai';
import {
  DEFAULT_PERSONA,
  buildResearchSystemPrompt,
  buildResearchUserPrompt,
  WRITER_SYSTEM_PROMPT,
  buildWriterUserPrompt,
  PIPELINE_OUTPUT_JSON_SCHEMA,
} from './prompts';
import { PipelineOutputSchema } from './schema';
import type { PipelineOutput } from './schema';

const SEARCH_MODEL = () => process.env.PIPELINE_SEARCH_MODEL ?? 'gemini-flash-latest';
const WRITER_MODEL = () => process.env.PIPELINE_MODEL ?? 'gemini-flash-latest';

function getClient(): GoogleGenAI {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('GEMINI_API_KEY environment variable is not set');
  return new GoogleGenAI({ apiKey: key });
}

/** True for transient errors worth retrying (model overload/rate limit) — not for bad prompts/schema. */
function isTransientError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return /"code":\s*(503|429|500)/.test(msg) || /UNAVAILABLE|RESOURCE_EXHAUSTED|overloaded/i.test(msg);
}

/** Retries a Gemini call up to 3 times with exponential backoff — daily cron
 * runs otherwise die on Google's frequent transient "high demand" 503s. */
async function withRetry<T>(fn: () => Promise<T>, label: string): Promise<T> {
  const delays = [1000, 3000, 8000];
  for (let attempt = 0; ; attempt++) {
    try {
      return await fn();
    } catch (err) {
      if (attempt >= delays.length || !isTransientError(err)) throw err;
      console.warn(`[Pipeline] ${label} failed transiently (attempt ${attempt + 1}), retrying in ${delays[attempt]}ms:`, err instanceof Error ? err.message : err);
      await new Promise(r => setTimeout(r, delays[attempt]));
    }
  }
}

export interface ResearchResult {
  output: PipelineOutput;
  inputTokens: number;
  outputTokens: number;
  modelUsed: string;
}

/**
 * Research a topic and write multilingual articles.
 * @param topic              The search topic
 * @param customSystemPrompt Game-specific persona (from game-config)
 * @param recentTitles       Recently published titles — the model must find a
 *                           new angle or return NO_STORY (duplicate prevention)
 */
export async function researchTopic(
  topic: string,
  customSystemPrompt?: string,
  recentTitles: string[] = [],
): Promise<ResearchResult> {
  const ai = getClient();

  let inputTokens = 0;
  let outputTokens = 0;

  // ── Phase A: research with Google Search grounding ────────────────────────
  const searchModel = SEARCH_MODEL();
  const research = await withRetry(() => ai.models.generateContent({
    model: searchModel,
    contents: buildResearchUserPrompt(topic, recentTitles),
    config: {
      systemInstruction: buildResearchSystemPrompt(customSystemPrompt ?? DEFAULT_PERSONA),
      tools: [{ googleSearch: {} }],
      maxOutputTokens: 4000,
      temperature: 0.3,
    },
  }), `research("${topic}")`);

  inputTokens += research.usageMetadata?.promptTokenCount ?? 0;
  outputTokens += research.usageMetadata?.candidatesTokenCount ?? 0;

  const finishReason = research.candidates?.[0]?.finishReason;
  if (finishReason && finishReason !== 'STOP' && finishReason !== 'MAX_TOKENS') {
    throw new Error(`Research blocked for topic "${topic}": ${finishReason}`);
  }

  const digest = (research.text ?? '').trim();
  if (!digest) throw new Error(`Research produced no digest for topic "${topic}"`);

  // No credible story found — return an empty output so the run completes cleanly.
  if (/^VERDICT:\s*NO_STORY/m.test(digest)) {
    console.log(`[Pipeline] NO_STORY for "${topic}"`);
    return {
      output: { search_queries_used: [], topic, articles: [] },
      inputTokens,
      outputTokens,
      modelUsed: searchModel,
    };
  }

  // ── Phase B: write articles with structured JSON output ──────────────────
  // No tools here — Gemini rejects combining tools with responseSchema.
  const writerModel = WRITER_MODEL();
  const writeResponse = await withRetry(() => ai.models.generateContent({
    model: writerModel,
    contents: buildWriterUserPrompt(topic, digest),
    config: {
      systemInstruction: WRITER_SYSTEM_PROMPT,
      responseMimeType: 'application/json',
      responseSchema: PIPELINE_OUTPUT_JSON_SCHEMA,
      maxOutputTokens: 16000,
      temperature: 0.5,
    },
  }), `write("${topic}")`);

  inputTokens += writeResponse.usageMetadata?.promptTokenCount ?? 0;
  outputTokens += writeResponse.usageMetadata?.candidatesTokenCount ?? 0;

  const writeFinish = writeResponse.candidates?.[0]?.finishReason;
  if (writeFinish === 'MAX_TOKENS') {
    throw new Error(`Writer output truncated for topic "${topic}" — increase maxOutputTokens`);
  }
  if (writeFinish && writeFinish !== 'STOP') {
    throw new Error(`Writer blocked for topic "${topic}": ${writeFinish}`);
  }

  const raw = (writeResponse.text ?? '').trim();
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    throw new Error(`Writer returned unparseable JSON for topic "${topic}"`);
  }

  const parsed = PipelineOutputSchema.safeParse(normalize(json));
  if (!parsed.success) {
    throw new Error(
      `Writer output failed validation for "${topic}": ${parsed.error.issues
        .slice(0, 3)
        .map(i => `${i.path.join('.')}: ${i.message}`)
        .join('; ')}`,
    );
  }

  return {
    output: parsed.data,
    inputTokens,
    outputTokens,
    modelUsed: `${searchModel}+${writerModel}`,
  };
}

/** Strip nulls (Gemini uses null for nullable optionals) and clamp scores. */
function normalize(raw: unknown): unknown {
  const obj = raw as Record<string, unknown>;
  const articles = Array.isArray(obj?.articles) ? obj.articles : [];
  return {
    ...obj,
    articles: articles.map((a) => {
      const art = { ...(a as Record<string, unknown>) };
      for (const key of ['cover_image_url', 'cover_alt', 'game_tag', 'difficulty']) {
        if (art[key] === null || art[key] === '') delete art[key];
      }
      if (typeof art.confidence_score === 'number') {
        art.confidence_score = Math.max(0, Math.min(1, art.confidence_score));
      }
      if (Array.isArray(art.sources)) {
        art.sources = (art.sources as Record<string, unknown>[]).map(s => {
          const src = { ...s };
          if (src.source_date === null || src.source_date === '') delete src.source_date;
          return src;
        });
      }
      return art;
    }),
  };
}
