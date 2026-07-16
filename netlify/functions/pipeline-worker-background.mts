/**
 * Netlify Background Function — pipeline worker.
 *
 * The `-background` suffix gives this function a 15-minute execution budget,
 * which the AI research pipeline needs (web search research can take
 * minutes per topic). Scheduled cron functions POST here and receive an
 * immediate 202; the pipeline then runs to completion in the background.
 *
 * Security: requires the CRON_SECRET bearer token — this endpoint is
 * otherwise publicly reachable.
 */

import { runGamePipeline } from '../../src/lib/pipeline/run-game';
import type { GameKey } from '../../src/lib/pipeline/game-config';

const VALID_GAMES: GameKey[] = [
  'gta6', 'gta_online', 'gta5', 'gta4', 'gta_sa', 'gta_vc', 'gta3', 'gta_series',
];

export default async function handler(req: Request) {
  const secret = process.env.CRON_SECRET ?? '';
  const auth = req.headers.get('authorization') ?? '';
  if (!secret || auth !== `Bearer ${secret}`) {
    console.error('[PipelineWorker] Unauthorized invocation rejected');
    return new Response('Unauthorized', { status: 401 });
  }

  let gameKey: GameKey = 'gta6';
  try {
    const body = await req.json() as { game_key?: string };
    if (body.game_key && VALID_GAMES.includes(body.game_key as GameKey)) {
      gameKey = body.game_key as GameKey;
    }
  } catch {
    // no body — default to gta6
  }

  console.log(`[PipelineWorker] Starting pipeline for ${gameKey}`);
  try {
    const result = await runGamePipeline(gameKey);
    console.log(`[PipelineWorker] Completed ${gameKey}:`, JSON.stringify({
      runId: result.runId,
      articles: result.articlesFound,
      published: result.autoPublished,
      review: result.sentToReview,
      tokens: result.totalTokens,
      model: result.modelUsed,
    }));
  } catch (err: unknown) {
    const error = err as Error;
    console.error(`[PipelineWorker] ${gameKey} failed:`, error.message);
  }
}
