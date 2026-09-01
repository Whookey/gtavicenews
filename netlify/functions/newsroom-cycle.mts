/**
 * The heartbeat.
 *
 * Scheduled functions get 30 seconds, which is nowhere near enough to write an
 * article, so this does almost nothing: it kicks the background worker and
 * returns. All the real work happens in newsroom-tick-background.
 *
 * Running every five minutes is the difference between a news site and a blog.
 * The old system woke four times a day on a fixed rota; a Rockstar
 * announcement at 14:07 waited until the next slot, by which point every
 * competitor had covered it and the search result was already decided.
 */

import type { Config } from '@netlify/functions';

const TASKS: Record<string, string> = {
  cycle: 'cycle',
  maintenance: 'maintenance',
};

export default async () => {
  return trigger('cycle');
};

export async function trigger(task: string): Promise<Response> {
  const base = process.env.URL ?? process.env.DEPLOY_URL ?? 'https://gtavicenews.com';
  const url = `${base}/.netlify/functions/newsroom-tick-background?task=${TASKS[task] ?? 'cycle'}`;

  try {
    // Fire and forget by design: a background function answers 202 immediately
    // and keeps working. Waiting for the body would just block this function
    // until its own 30-second limit for no benefit.
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'x-cron-secret': process.env.CRON_SECRET ?? '',
        'content-type': 'application/json',
      },
      signal: AbortSignal.timeout(10_000),
    });

    // 202 is the expected answer. Anything else means the worker did not
    // start at all, which is worth knowing about rather than assuming.
    if (res.status !== 202 && !res.ok) {
      console.error(`[cycle] worker did not accept ${task}: HTTP ${res.status}`);
    }
    return new Response(JSON.stringify({ triggered: task, status: res.status }), {
      headers: { 'content-type': 'application/json' },
    });
  } catch (err) {
    console.error('[cycle] failed to trigger worker:', err instanceof Error ? err.message : err);
    return new Response(JSON.stringify({ triggered: task, error: String(err) }), { status: 500 });
  }
}

export const config: Config = {
  schedule: '*/5 * * * *',
};
