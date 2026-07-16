/**
 * Netlify Scheduled Function — Classic GTA rotation
 * Runs every day at 18:00 UTC. Day of week picks the game:
 * Mon=GTA5 Tue=SA Wed=GTA4 Thu=VC Fri=GTA3 Sat=GTA5 Sun=Series
 * Dispatches to the background worker (15-min budget).
 */
import type { Config } from '@netlify/functions';
import { getClassicGameForToday } from '../../src/lib/pipeline/game-config';

export default async function handler() {
  const siteUrl = process.env.URL ?? process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
  const cronSecret = process.env.CRON_SECRET ?? '';
  const gameKey = getClassicGameForToday();

  const res = await fetch(`${siteUrl}/.netlify/functions/pipeline-worker-background`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${cronSecret}`,
    },
    body: JSON.stringify({ game_key: gameKey }),
  });

  console.log(`[CRON/classic] Dispatched ${gameKey} to background worker: ${res.status}`);
  return Response.json({ ok: res.status === 202 || res.ok, dispatched: gameKey });
}

export const config: Config = {
  schedule: '0 18 * * *',  // Every day at 18:00 UTC
};
