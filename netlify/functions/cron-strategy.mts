/**
 * Netlify Scheduled Function — Weekly Strategy (GTA Series editorial)
 * Runs every Monday at 08:00 UTC.
 * Dispatches to the background worker (15-min budget).
 */
import type { Config } from '@netlify/functions';

export default async function handler() {
  const siteUrl = process.env.URL ?? process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
  const cronSecret = process.env.CRON_SECRET ?? '';

  const res = await fetch(`${siteUrl}/.netlify/functions/pipeline-worker-background`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${cronSecret}`,
    },
    body: JSON.stringify({ game_key: 'gta_series' }),
  });

  console.log(`[CRON/strategy] Dispatched gta_series to background worker: ${res.status}`);
  return Response.json({ ok: res.status === 202 || res.ok, dispatched: 'gta_series' });
}

export const config: Config = {
  schedule: '0 8 * * 1',  // Every Monday at 08:00 UTC
};
