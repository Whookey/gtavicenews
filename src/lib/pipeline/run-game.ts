/**
 * Shared helper that runs the pipeline for a specific game.
 * Used by all cron API routes to avoid code duplication.
 */

import { createAdminClient } from '@/lib/supabase/admin';
import { researchTopic } from './research';
import { publishPipelineResults, getPipelineConfig } from './publisher';
import { GAME_CONFIGS, getTopicForRun } from './game-config';
import type { GameKey } from './game-config';

export interface GameRunResult {
  runId: string;
  gameKey: GameKey;
  topicsResearched: string[];
  articlesFound: number;
  autoPublished: number;
  sentToReview: number;
  totalTokens: number;
  modelUsed: string;
}

export async function runGamePipeline(gameKey: GameKey): Promise<GameRunResult> {
  const sb = createAdminClient();
  const config = await getPipelineConfig();

  if (!config.is_active) throw new Error('Pipeline is disabled in config');
  if (!process.env.OPENAI_API_KEY) throw new Error('OPENAI_API_KEY not configured');

  const gameConfig = GAME_CONFIGS[gameKey];
  if (!gameConfig) throw new Error(`Unknown game_key: ${gameKey}`);

  // Create a pipeline_runs record
  const { data: run, error: runError } = await sb
    .from('pipeline_runs')
    .insert({ status: 'running', topics_searched: [], game_key: gameKey })
    .select('id')
    .single();

  if (runError || !run) throw new Error(`Failed to create run record: ${runError?.message}`);

  const runId = run.id;
  const topicsResearched: string[] = [];
  let totalInputTokens  = 0;
  let totalOutputTokens = 0;
  let modelUsed = 'gpt-4o-search-preview';
  let autoPublished = 0;
  let sentToReview  = 0;
  let articlesFound = 0;

  try {
    // Research N topics (topicsPerRun) for this game
    for (let i = 0; i < gameConfig.topicsPerRun; i++) {
      // Rotate topics based on today + run index
      const dayOffset = new Date().getDay() * gameConfig.topicsPerRun + i;
      const topic = getTopicForRun(gameConfig, dayOffset);
      topicsResearched.push(topic);

      console.log(`[Pipeline/${gameKey}] Run ${runId} — topic ${i + 1}/${gameConfig.topicsPerRun}: "${topic}"`);

      const result = await researchTopic(topic, gameConfig.systemPrompt);
      const { output, inputTokens, outputTokens } = result;
      modelUsed = result.modelUsed;

      totalInputTokens  += inputTokens;
      totalOutputTokens += outputTokens;
      articlesFound     += output.articles.length;

      const publishResult = await publishPipelineResults(
        runId,
        [output],
        config.auto_publish_min_confidence,
        config.auto_publish_source_quality,
        gameKey,
      );

      autoPublished += publishResult.autoPublished;
      sentToReview  += publishResult.sentToReview;
    }

    await sb.from('pipeline_runs').update({
      status: 'completed',
      topics_searched: topicsResearched,
      articles_found: articlesFound,
      auto_published: autoPublished,
      sent_to_review: sentToReview,
      input_tokens:  totalInputTokens,
      output_tokens: totalOutputTokens,
      completed_at: new Date().toISOString(),
    }).eq('id', runId);

    return {
      runId,
      gameKey,
      topicsResearched,
      articlesFound,
      autoPublished,
      sentToReview,
      totalTokens: totalInputTokens + totalOutputTokens,
      modelUsed,
    };

  } catch (err: unknown) {
    const error = err as Error;
    console.error(`[Pipeline/${gameKey}] Run ${runId} failed:`, error.message);
    await sb.from('pipeline_runs').update({
      status: 'failed',
      error_message: error.message,
      completed_at: new Date().toISOString(),
    }).eq('id', runId);
    throw error;
  }
}
