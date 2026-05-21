/**
 * Netlify Scheduled Function — Weekly Strategy
 * Runs every Monday at 08:00 UTC
 * GTA Series editorial + gap analysis
 */
import type { Config } from '@netlify/functions';

export default async function handler() {
  const siteUrl    = process.env.URL ?? process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
  const cronSecret = process.env.CRON_SECRET ?? '';

  try {
    const res = await fetch(`${siteUrl}/api/cron/strategy`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${cronSecret}`,
        'x-netlify-scheduled': 'true',
      },
    });
    const data = await res.json();
    console.log('[CRON/strategy] Result:', JSON.stringify(data));
    return Response.json({ ok: res.ok, ...data });
  } catch (err: unknown) {
    const error = err as Error;
    console.error('[CRON/strategy] Failed:', error.message);
    return Response.json({ ok: false, error: error.message }, { status: 500 });
  }
}

export const config: Config = {
  schedule: '0 8 * * 1',  // Every Monday at 08:00 UTC
};
