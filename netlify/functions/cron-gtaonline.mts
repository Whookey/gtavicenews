/**
 * Netlify Scheduled Function — GTA Online Pipeline
 * Runs every day at 12:00 UTC
 * Produces 1 topic × 3 locales = 3 articles
 */
import type { Config } from '@netlify/functions';

export default async function handler() {
  const siteUrl    = process.env.URL ?? process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
  const cronSecret = process.env.CRON_SECRET ?? '';

  try {
    const res = await fetch(`${siteUrl}/api/cron/gtaonline`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${cronSecret}`,
        'x-netlify-scheduled': 'true',
      },
    });
    const data = await res.json();
    console.log('[CRON/gtaonline] Result:', JSON.stringify(data));
    return Response.json({ ok: res.ok, ...data });
  } catch (err: unknown) {
    const error = err as Error;
    console.error('[CRON/gtaonline] Failed:', error.message);
    return Response.json({ ok: false, error: error.message }, { status: 500 });
  }
}

export const config: Config = {
  schedule: '0 12 * * *',  // Every day at 12:00 UTC
};
