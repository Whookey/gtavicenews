/**
 * The newsroom's long-running worker.
 *
 * A background function because the work genuinely takes minutes: writing an
 * article is one or more model round-trips, and Netlify gives scheduled
 * functions 30 seconds. Background functions get 15.
 *
 * The hazard of this arrangement — and the one that cost this project 17 days
 * of publishing — is that a background function returns 202 to its caller
 * before the handler runs, so everything after that point fails silently.
 * Two things address it here:
 *
 *   * every stage writes to `newsroom_events`, so failures are visible in the
 *     database rather than only in a log nobody reads
 *   * the outermost try/catch records the failure before rethrowing, so even
 *     an import-time-shaped error leaves a trace
 *
 * Invoked by the scheduled `newsroom-cycle` function, and guarded by
 * CRON_SECRET so it is not a public "spend my AI budget" endpoint.
 */

import type { Config, Context } from '@netlify/functions';

export default async (req: Request, _context: Context) => {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get('x-cron-secret') !== secret) {
    return new Response('forbidden', { status: 403 });
  }

  const task = new URL(req.url).searchParams.get('task') ?? 'cycle';
  const started = Date.now();

  // Imported inside the handler, not at module scope. A throw during a
  // top-level import of a background function is invisible: the 202 has
  // already gone out and there is no handler yet to catch it.
  const { logInfo, logError, errMessage } = await import('../../src/lib/newsroom/log.js');

  try {
    if (task === 'cycle') {
      const { runCycle, runWorker, autoDetectLaunch } = await import('../../src/lib/newsroom/orchestrator.js');

      const cycle = await runCycle();
      await autoDetectLaunch();

      // Drain the queue with whatever of the 15 minutes is left, minus a
      // margin so the worker stops cleanly instead of being killed mid-job.
      const elapsed = Date.now() - started;
      const worker = await runWorker({ limit: 5, budgetMs: Math.max(60_000, 13 * 60_000 - elapsed) });

      await logInfo('jobs', 'tick finished', {
        seconds: Math.round((Date.now() - started) / 1000), cycle, worker,
      });
      return new Response(JSON.stringify({ ok: true, cycle, worker }), {
        headers: { 'content-type': 'application/json' },
      });
    }

    if (task === 'maintenance') {
      const { queueDecayedArticles } = await import('../../src/lib/newsroom/refresh.js');
      const { analyzeGaps, queueEvergreenWork } = await import('../../src/lib/newsroom/evergreen.js');
      const { rollupPageMetrics } = await import('../../src/lib/newsroom/analytics.js');
      const { runWorker } = await import('../../src/lib/newsroom/orchestrator.js');

      const decayed = await queueDecayedArticles();
      const gaps = await analyzeGaps();
      const evergreen = await queueEvergreenWork();
      const metrics = await rollupPageMetrics();

      const elapsed = Date.now() - started;
      const worker = await runWorker({ limit: 4, budgetMs: Math.max(60_000, 12 * 60_000 - elapsed) });

      await logInfo('jobs', 'maintenance finished', { decayed, gaps, evergreen, metrics, worker });
      return new Response(JSON.stringify({ ok: true, decayed, gaps, evergreen, metrics, worker }), {
        headers: { 'content-type': 'application/json' },
      });
    }

    if (task === 'worker') {
      const { runWorker } = await import('../../src/lib/newsroom/orchestrator.js');
      const worker = await runWorker({ limit: 6, budgetMs: 13 * 60_000 });
      return new Response(JSON.stringify({ ok: true, worker }), {
        headers: { 'content-type': 'application/json' },
      });
    }

    return new Response(`unknown task: ${task}`, { status: 400 });
  } catch (err) {
    await logError('jobs', `tick "${task}" threw`, {
      error: errMessage(err),
      seconds: Math.round((Date.now() - started) / 1000),
    });
    throw err;
  }
};

export const config: Config = {
  // Explicit, though the -background filename suffix already implies it.
  background: true,
};
