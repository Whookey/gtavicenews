/**
 * Netlify Scheduled Function — GTA Online Pipeline
 * Runs Tue/Thu/Sat at 12:00 UTC.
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
    body: JSON.stringify({ game_key: 'gta_online' }),
  });

  console.log(`[CRON/gtaonline] Dispatched to background worker: ${res.status}`);
  return Response.json({ ok: res.status === 202 || res.ok, dispatched: 'gta_online' });
}

export const config: Config = {
  schedule: '0 12 * * 2,4,6',  // Tue/Thu/Sat at 12:00 UTC
};
