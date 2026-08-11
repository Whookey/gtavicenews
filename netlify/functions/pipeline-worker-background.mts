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
 *
 * OBSERVABILITY: a background function returns 202 to its caller *before*
 * the handler runs, so anything that fails in here — a module that won't
 * resolve in the function bundle, a missing env var, a thrown import — is
 * completely invisible from outside. That is exactly how this pipeline sat
 * dead for 17 days while the cron dispatched successfully every day.
 *
 * So: every invocation writes a row to pipeline_runs *before* touching the
 * pipeline, using plain fetch against Supabase's REST API rather than the
 * JS SDK. Using fetch is deliberate — the heartbeat must not depend on the
 * same import chain whose failure it exists to report. The pipeline import
 * is likewise dynamic and wrapped, so a load failure is recorded instead of
 * silently killing the process.
 */

const VALID_GAMES = [
  'gta6', 'gta_online', 'gta5', 'gta4', 'gta_sa', 'gta_vc', 'gta3', 'gta_series',
] as const;
type GameKey = (typeof VALID_GAMES)[number];

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY ?? '';

/** Inserts a pipeline_runs row via REST; returns its id (or null). */
async function recordRun(fields: Record<string, unknown>): Promise<string | null> {
  if (!SUPABASE_URL || !SERVICE_KEY) return null;
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/pipeline_runs`, {
      method: 'POST',
      headers: {
        apikey: SERVICE_KEY,
        Authorization: `Bearer ${SERVICE_KEY}`,
        'Content-Type': 'application/json',
        Prefer: 'return=representation',
      },
      body: JSON.stringify(fields),
    });
    if (!res.ok) return null;
    const rows = await res.json() as Array<{ id: string }>;
    return rows[0]?.id ?? null;
  } catch {
    return null;
  }
}

async function updateRun(id: string, fields: Record<string, unknown>): Promise<void> {
  if (!SUPABASE_URL || !SERVICE_KEY || !id) return;
  try {
    await fetch(`${SUPABASE_URL}/rest/v1/pipeline_runs?id=eq.${id}`, {
      method: 'PATCH',
      headers: {
        apikey: SERVICE_KEY,
        Authorization: `Bearer ${SERVICE_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(fields),
    });
  } catch {
    /* best-effort */
  }
}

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
    if (body.game_key && (VALID_GAMES as readonly string[]).includes(body.game_key)) {
      gameKey = body.game_key as GameKey;
    }
  } catch {
    // no body — default to gta6
  }

  // Heartbeat first, so "the worker was reached" is provable even if the
  // pipeline itself never loads.
  const heartbeatId = await recordRun({
    status: 'running',
    topics_searched: [],
    game_key: gameKey,
    error_message: 'worker reached; pipeline not yet started',
  });

  console.log(`[PipelineWorker] Starting pipeline for ${gameKey} (heartbeat=${heartbeatId})`);

  try {
    const { runGamePipeline } = await import('../../src/lib/pipeline/run-game');

    // run-game creates its own pipeline_runs row, so this heartbeat row has
    // done its job once we get here — mark it and let the real row take over.
    if (heartbeatId) {
      await updateRun(heartbeatId, {
        status: 'completed',
        error_message: 'heartbeat only — see the run row created by run-game',
        completed_at: new Date().toISOString(),
      });
    }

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
    console.error(`[PipelineWorker] ${gameKey} failed:`, error?.message, error?.stack);
    if (heartbeatId) {
      await updateRun(heartbeatId, {
        status: 'failed',
        error_message: `worker failed: ${error?.message ?? String(err)}`.slice(0, 2000),
        completed_at: new Date().toISOString(),
      });
    }
  }
}
