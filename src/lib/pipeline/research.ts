import OpenAI from 'openai';
import { SYSTEM_PROMPT, buildUserPrompt } from './prompts';
import { PipelineOutputSchema } from './schema';
import type { PipelineOutput } from './schema';

function getOpenAI(): OpenAI {
  const key = process.env.OPENAI_API_KEY;
  if (!key) throw new Error('OPENAI_API_KEY environment variable is not set');
  return new OpenAI({ apiKey: key });
}

export interface ResearchResult {
  output: PipelineOutput;
  inputTokens: number;
  outputTokens: number;
  modelUsed: string;
}

/**
 * Research a topic using the AI pipeline.
 * Tries gpt-4o-search-preview first (has web search), falls back to gpt-4o.
 * @param topic             The search topic
 * @param customSystemPrompt  Game-specific system prompt override
 */
export async function researchTopic(
  topic: string,
  customSystemPrompt?: string,
): Promise<ResearchResult> {
  const openai = getOpenAI();
  const systemPrompt = customSystemPrompt ?? SYSTEM_PROMPT;

  // Model list: search model first, then standard model as fallback
  const models = ['gpt-4o-search-preview', 'gpt-4o'];
  let lastError: Error | null = null;

  for (const model of models) {
    try {
      const isSearchModel = model === 'gpt-4o-search-preview';

      // gpt-4o-search-preview does NOT support: temperature, response_format
      const requestParams = {
        model,
        messages: [
          { role: 'system' as const, content: systemPrompt },
          { role: 'user'   as const, content: buildUserPrompt(topic) },
        ],
        max_tokens: 6000,
        ...(isSearchModel
          ? {}
          : {
              response_format: { type: 'json_object' as const },
              temperature: 0.3,
            }
        ),
      };

      const completion = await openai.chat.completions.create(requestParams);

      const raw   = completion.choices[0]?.message?.content ?? '';
      const usage = completion.usage;

      // Try to extract JSON — if this fails, fall through to next model
      const json = extractJson(raw);
      if (!json) {
        console.warn(`[Pipeline] ${model} returned non-JSON for "${topic}", trying next model`);
        lastError = new Error(`${model} returned no parseable JSON`);
        continue; // try next model
      }

      const parsed = PipelineOutputSchema.safeParse(json);
      if (!parsed.success) {
        console.warn(`[Pipeline] Schema issues for "${topic}":`, parsed.error.issues.slice(0, 3));
        // Try lenient coerce — if that also fails, try next model
        try {
          const lenient = coercePipelineOutput(json, topic);
          if (lenient.articles.length === 0) {
            lastError = new Error(`${model} returned empty articles`);
            continue;
          }
          return {
            output: lenient,
            inputTokens:  usage?.prompt_tokens ?? 0,
            outputTokens: usage?.completion_tokens ?? 0,
            modelUsed: model,
          };
        } catch {
          lastError = new Error(`${model} coerce failed`);
          continue;
        }
      }

      return {
        output:       parsed.data,
        inputTokens:  usage?.prompt_tokens ?? 0,
        outputTokens: usage?.completion_tokens ?? 0,
        modelUsed: model,
      };

    } catch (err: unknown) {
      const error = err as Error;
      console.warn(`[Pipeline] ${model} error: ${error.message}`);
      lastError = error;
      continue; // always try next model on any error
    }
  }

  throw lastError ?? new Error('All models failed for topic: ' + topic);
}

// ── JSON extraction helpers ────────────────────────────────────────────────

function extractJson(text: string): unknown | null {
  if (!text?.trim()) return null;

  // 1. Direct parse
  try { return JSON.parse(text.trim()); } catch { /* continue */ }

  // 2. JSON in code block ```json ... ```
  const codeBlock = text.match(/```(?:json)?\s*([\s\S]+?)```/);
  if (codeBlock) {
    try { return JSON.parse(codeBlock[1].trim()); } catch { /* continue */ }
  }

  // 3. Everything between the first { and last }
  const start = text.indexOf('{');
  const end   = text.lastIndexOf('}');
  if (start !== -1 && end > start) {
    try { return JSON.parse(text.slice(start, end + 1)); } catch { /* continue */ }
  }

  // 4. Try stripping any leading text before the JSON
  const match = text.match(/(\{[\s\S]*\})/);
  if (match) {
    try { return JSON.parse(match[1]); } catch { /* continue */ }
  }

  return null;
}

function coercePipelineOutput(raw: unknown, topic: string): PipelineOutput {
  const obj      = raw as Record<string, unknown>;
  const articles = Array.isArray(obj?.articles) ? obj.articles : [];

  return {
    search_queries_used: Array.isArray(obj?.search_queries_used)
      ? obj.search_queries_used as string[]
      : [],
    topic: typeof obj?.topic === 'string' ? obj.topic : topic,
    articles: articles.map((a: unknown) => {
      const art = a as Record<string, unknown>;
      return {
        locale: (['tr', 'es', 'de'].includes(art?.locale as string)
          ? art.locale : 'tr') as 'tr' | 'es' | 'de',
        title:   String(art?.title ?? 'Untitled'),
        summary: String(art?.summary ?? ''),
        body_html: String(art?.body_html ?? '<p>İçerik yükleniyor...</p>'),
        category: (['news','leaks','gameplay','characters','map','release','other']
          .includes(art?.category as string)
          ? art.category : 'news') as PipelineOutput['articles'][0]['category'],
        tags: Array.isArray(art?.tags) ? art.tags as string[] : [],
        trust_label: (['official','trusted_source','rumor','speculation']
          .includes(art?.trust_label as string)
          ? art.trust_label : 'trusted_source') as PipelineOutput['articles'][0]['trust_label'],
        confidence_score: typeof art?.confidence_score === 'number'
          ? Math.max(0, Math.min(1, art.confidence_score)) : 0.5,
        source_quality: (['high','medium','low'].includes(art?.source_quality as string)
          ? art.source_quality : 'medium') as 'high' | 'medium' | 'low',
        sources: Array.isArray(art?.sources)
          ? (art.sources as Record<string,unknown>[]).map(s => ({
              source_name: String(s?.source_name ?? 'Unknown'),
              source_url:  String(s?.source_url  ?? 'https://rockstargames.com'),
              source_date: typeof s?.source_date === 'string' ? s.source_date : undefined,
            }))
          : [{ source_name: 'Rockstar Games', source_url: 'https://rockstargames.com' }],
        cover_image_url: typeof art?.cover_image_url === 'string'
          ? art.cover_image_url : undefined,
        cover_alt:  typeof art?.cover_alt === 'string'  ? art.cover_alt  : undefined,
        is_guide:   Boolean(art?.is_guide),
        game_tag:   typeof art?.game_tag  === 'string'  ? art.game_tag   as PipelineOutput['articles'][0]['game_tag']   : undefined,
        difficulty: typeof art?.difficulty === 'string' ? art.difficulty as PipelineOutput['articles'][0]['difficulty'] : undefined,
      };
    }),
  };
}
