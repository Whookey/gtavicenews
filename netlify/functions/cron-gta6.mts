/**
 * Netlify Scheduled Function — GTA VI Pipeline
 * Runs every day at 09:00 UTC
 * Produces 2 topics × 3 locales = 6 articles
 */
import type { Config } from '@netlify/functions';

export default async function handler() {
  const siteUrl    = process.env.URL ?? process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
  const cronSecret = process.env.CRON_SECRET ?? '';

  try {
    const res = await fetch(`${siteUrl}/api/cron/gta6`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${cronSecret}`,
        'x-netlify-scheduled': 'true',
      },
    });
    const data = await res.json();
    console.log('[CRON/gta6] Result:', JSON.stringify(data));
    return Response.json({ ok: res.ok, ...data });
  } catch (err: unknown) {
    const error = err as Error;
    console.error('[CRON/gta6] Failed:', error.message);
    return Response.json({ ok: false, error: error.message }, { status: 500 });
  }
}

export const config: Config = {
  schedule: '0 9 * * *',  // Every day at 09:00 UTC
};
