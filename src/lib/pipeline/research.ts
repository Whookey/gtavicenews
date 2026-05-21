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
 * @param topic      The search topic
 * @param customSystemPrompt  Override the default system prompt (for game-specific research)
 */
export async function researchTopic(
  topic: string,
  customSystemPrompt?: string,
): Promise<ResearchResult> {
  const openai = getOpenAI();
  const systemPrompt = customSystemPrompt ?? SYSTEM_PROMPT;

  const models = ['gpt-4o-search-preview', 'gpt-4o'];
  let lastError: Error | null = null;

  for (const model of models) {
    try {
      const isSearchModel = model === 'gpt-4o-search-preview';

      const completion = await openai.chat.completions.create({
        model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user',   content: buildUserPrompt(topic) },
        ],
        // search-preview doesn't support temperature or response_format
        ...(isSearchModel ? {} : {
          response_format: { type: 'json_object' as const },
          temperature: 0.3,
        }),
        max_tokens: 5000,
      });

      const raw   = completion.choices[0]?.message?.content ?? '';
      const usage = completion.usage;
      const json  = extractJson(raw);

      if (!json) throw new Error(`Model returned no parseable JSON for topic: ${topic}`);

      const parsed = PipelineOutputSchema.safeParse(json);
      if (!parsed.success) {
        console.warn(`[Pipeline] Schema validation issues for "${topic}":`, parsed.error.issues.slice(0, 3));
        const lenient = coercePipelineOutput(json, topic);
        return {
          output: lenient,
          inputTokens: usage?.prompt_tokens ?? 0,
          outputTokens: usage?.completion_tokens ?? 0,
          modelUsed: model,
        };
      }

      return {
        output: parsed.data,
        inputTokens: usage?.prompt_tokens ?? 0,
        outputTokens: usage?.completion_tokens ?? 0,
        modelUsed: model,
      };

    } catch (err: unknown) {
      const error = err as Error;
      if (error.message?.includes('model') || error.message?.includes('not found')) {
        lastError = error;
        continue;
      }
      throw error;
    }
  }

  throw lastError ?? new Error('All models failed');
}

function extractJson(text: string): unknown | null {
  try { return JSON.parse(text.trim()); } catch { /* continue */ }
  const codeBlockMatch = text.match(/```(?:json)?\s*([\s\S]+?)```/);
  if (codeBlockMatch) {
    try { return JSON.parse(codeBlockMatch[1].trim()); } catch { /* continue */ }
  }
  const start = text.indexOf('{');
  const end   = text.lastIndexOf('}');
  if (start !== -1 && end !== -1 && end > start) {
    try { return JSON.parse(text.slice(start, end + 1)); } catch { /* continue */ }
  }
  return null;
}

function coercePipelineOutput(raw: unknown, topic: string): PipelineOutput {
  const obj      = raw as Record<string, unknown>;
  const articles = Array.isArray(obj?.articles) ? obj.articles : [];

  return {
    search_queries_used: Array.isArray(obj?.search_queries_used) ? obj.search_queries_used as string[] : [],
    topic: typeof obj?.topic === 'string' ? obj.topic : topic,
    articles: articles.map((a: unknown) => {
      const art = a as Record<string, unknown>;
      return {
        locale: (['tr', 'es', 'de'].includes(art?.locale as string) ? art.locale : 'tr') as 'tr' | 'es' | 'de',
        title:  String(art?.title ?? 'Untitled'),
        summary: String(art?.summary ?? ''),
        body_html: String(art?.body_html ?? '<p>Content pending.</p>'),
        category: (['news','leaks','gameplay','characters','map','release','other'].includes(art?.category as string) ? art.category : 'news') as PipelineOutput['articles'][0]['category'],
        tags: Array.isArray(art?.tags) ? art.tags as string[] : [],
        trust_label: (['official','trusted_source','rumor','speculation'].includes(art?.trust_label as string) ? art.trust_label : 'trusted_source') as PipelineOutput['articles'][0]['trust_label'],
        confidence_score: typeof art?.confidence_score === 'number' ? Math.max(0, Math.min(1, art.confidence_score)) : 0.5,
        source_quality: (['high','medium','low'].includes(art?.source_quality as string) ? art.source_quality : 'medium') as 'high' | 'medium' | 'low',
        sources: Array.isArray(art?.sources) ? (art.sources as Record<string,unknown>[]).map(s => ({
          source_name: String(s?.source_name ?? 'Unknown'),
          source_url:  String(s?.source_url  ?? 'https://example.com'),
          source_date: typeof s?.source_date === 'string' ? s.source_date : undefined,
        })) : [{ source_name: 'Research', source_url: 'https://example.com' }],
        cover_image_url: typeof art?.cover_image_url === 'string' ? art.cover_image_url : undefined,
        cover_alt:       typeof art?.cover_alt === 'string' ? art.cover_alt : undefined,
        is_guide: Boolean(art?.is_guide),
        game_tag:  typeof art?.game_tag === 'string' ? art.game_tag  as PipelineOutput['articles'][0]['game_tag']  : undefined,
        difficulty: typeof art?.difficulty === 'string' ? art.difficulty as PipelineOutput['articles'][0]['difficulty'] : undefined,
      };
    }),
  };
}
