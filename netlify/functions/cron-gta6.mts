/**
 * Netlify Scheduled Function — GTA VI Pipeline
 * Runs every day at 09:00 UTC.
 * Dispatches to the background worker (15-min budget) — the AI research
 * pipeline takes minutes per topic, beyond a synchronous function's limit.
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
    body: JSON.stringify({ game_key: 'gta6' }),
  });

  console.log(`[CRON/gta6] Dispatched to background worker: ${res.status}`);
  return Response.json({ ok: res.status === 202 || res.ok, dispatched: 'gta6' });
}

export const config: Config = {
  schedule: '0 9 * * *',  // Every day at 09:00 UTC
};
