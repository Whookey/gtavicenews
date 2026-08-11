import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';

/**
 * GET /api/cron/health  (Bearer CRON_SECRET)
 *
 * Reports whether the scheduled pipeline can actually run in *this*
 * environment. Exists because a Netlify background function returns 202
 * before its handler runs, so a crash-on-load (missing env var, unresolved
 * import) is completely invisible from the outside — which is exactly how
 * the pipeline sat dead for 17 days without anyone noticing.
 */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const auth = req.headers.get('authorization') ?? '';
  if (!secret || auth !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const env = {
    GEMINI_API_KEY: !!process.env.GEMINI_API_KEY,
    SUPABASE_SERVICE_ROLE_KEY: !!process.env.SUPABASE_SERVICE_ROLE_KEY,
    NEXT_PUBLIC_SUPABASE_URL: !!process.env.NEXT_PUBLIC_SUPABASE_URL,
    CRON_SECRET: !!process.env.CRON_SECRET,
    X_API_KEY: !!process.env.X_API_KEY,
    X_API_SECRET: !!process.env.X_API_SECRET,
    X_ACCESS_TOKEN: !!process.env.X_ACCESS_TOKEN,
    X_ACCESS_TOKEN_SECRET: !!process.env.X_ACCESS_TOKEN_SECRET,
  };

  // Names only, never values. A boolean false above can mean "not set" or
  // "set under a misspelled name", and those need completely different
  // fixes — listing the names present makes a typo like X_ACCES_TOKEN or a
  // trailing space immediately obvious instead of guessable.
  const relatedEnvNames = Object.keys(process.env)
    .filter(name => /^(X_|TWITTER_|RESEND_|EMAIL_)/.test(name))
    .sort();

  // Import the pipeline entry point the same way the background worker does.
  // If any module in that chain fails to resolve, this is where we see it.
  let pipelineImport: { ok: boolean; error?: string };
  try {
    const mod = await import('@/lib/pipeline/run-game');
    pipelineImport = { ok: typeof mod.runGamePipeline === 'function' };
  } catch (err) {
    pipelineImport = { ok: false, error: err instanceof Error ? err.message : String(err) };
  }

  let lastRun: Record<string, unknown> | null = null;
  let dbError: string | undefined;
  try {
    const sb = createAdminClient();
    const { data, error } = await sb
      .from('pipeline_runs')
      .select('id, game_key, status, started_at, completed_at, articles_found, auto_published, error_message')
      .order('started_at', { ascending: false })
      .limit(1);
    if (error) dbError = error.message;
    lastRun = data?.[0] ?? null;
  } catch (err) {
    dbError = err instanceof Error ? err.message : String(err);
  }

  const staleHours = lastRun?.started_at
    ? (Date.now() - new Date(lastRun.started_at as string).getTime()) / 3_600_000
    : null;

  const healthy = Object.values(env).every(Boolean) && pipelineImport.ok && !dbError;

  return NextResponse.json({
    healthy,
    env,
    relatedEnvNames,
    pipelineImport,
    lastRun,
    hoursSinceLastRun: staleHours === null ? null : Number(staleHours.toFixed(1)),
    dbError,
    now: new Date().toISOString(),
  });
}
