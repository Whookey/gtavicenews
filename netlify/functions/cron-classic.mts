/**
 * Netlify Scheduled Function — Classic GTA Rotation
 * Runs every day at 18:00 UTC
 * Rotates through GTA5/SA/4/VC/3/Series by day of week
 */
import type { Config } from '@netlify/functions';

export default async function handler() {
  const siteUrl    = process.env.URL ?? process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
  const cronSecret = process.env.CRON_SECRET ?? '';

  try {
    const res = await fetch(`${siteUrl}/api/cron/classic`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${cronSecret}`,
        'x-netlify-scheduled': 'true',
      },
    });
    const data = await res.json();
    console.log('[CRON/classic] Result:', JSON.stringify(data));
    return Response.json({ ok: res.ok, ...data });
  } catch (err: unknown) {
    const error = err as Error;
    console.error('[CRON/classic] Failed:', error.message);
    return Response.json({ ok: false, error: error.message }, { status: 500 });
  }
}

export const config: Config = {
  schedule: '0 18 * * *',  // Every day at 18:00 UTC
};
