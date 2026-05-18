/**
 * Netlify Scheduled Function — runs daily at 08:00 UTC
 * Triggers the AI research pipeline via the Next.js API route.
 *
 * Schedule: every day at 08:00 UTC
 */

import type { Config } from '@netlify/functions';

export default async function handler() {
  const siteUrl = process.env.URL ?? process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
  const cronSecret = process.env.CRON_SECRET ?? '';

  try {
    const res = await fetch(`${siteUrl}/api/pipeline/run`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${cronSecret}`,
        'x-netlify-scheduled': 'true',
      },
    });

    const data = await res.json();
    console.log('[CRON] Pipeline result:', JSON.stringify(data));

    return Response.json({ ok: true, ...data });
  } catch (err: unknown) {
    const error = err as Error;
    console.error('[CRON] Pipeline failed:', error.message);
    return Response.json({ ok: false, error: error.message }, { status: 500 });
  }
}

export const config: Config = {
  schedule: '0 8 * * *',   // Every day at 08:00 UTC
};
