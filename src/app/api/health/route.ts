import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { chainFor } from '@/lib/ai/provider';

/**
 * Health and configuration check.
 *
 * Reports which credentials are *present*, never their values. This exists
 * because the alternative is guessing: a missing environment variable on
 * Netlify produces a silent 403 or an empty result rather than an error, and
 * the previous version of this project lost seventeen days of publishing to
 * exactly that class of invisible misconfiguration.
 *
 * Public and unauthenticated on purpose — it discloses nothing an attacker
 * could use, and requiring a secret to check whether the secret is set is a
 * chicken-and-egg problem during an incident.
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function present(name: string): boolean {
  return Boolean(process.env[name]);
}

export async function GET() {
  const env = {
    supabase_url: present('NEXT_PUBLIC_SUPABASE_URL'),
    supabase_anon: present('NEXT_PUBLIC_SUPABASE_ANON_KEY'),
    supabase_service_role: present('SUPABASE_SERVICE_ROLE_KEY'),
    gemini: present('GEMINI_API_KEY'),
    openai: present('OPENAI_API_KEY'),
    cron_secret: present('CRON_SECRET'),
    admin_secret: present('ADMIN_SECRET'),
    admin_password: present('ADMIN_PASSWORD'),
    x_credentials: ['X_API_KEY', 'X_API_SECRET', 'X_ACCESS_TOKEN', 'X_ACCESS_TOKEN_SECRET'].every(present),
    adsense_client: present('NEXT_PUBLIC_ADSENSE_CLIENT'),
    site_url: process.env.NEXT_PUBLIC_SITE_URL ?? null,
  };

  let db: Record<string, unknown> = { ok: false };
  try {
    const sb = createAdminClient();
    const since = new Date(Date.now() - 86_400_000).toISOString();

    const [latest, signals, jobs] = await Promise.all([
      sb.from('articles').select('published_at').eq('locale', 'en').eq('status', 'published')
        .is('deleted_at', null).order('published_at', { ascending: false }).limit(1),
      sb.from('signals').select('*', { count: 'exact', head: true }).gte('retrieved_at', since),
      sb.from('jobs').select('*', { count: 'exact', head: true }).eq('status', 'failed'),
    ]);

    const last = latest.data?.[0]?.published_at as string | undefined;
    db = {
      ok: true,
      last_publish: last ?? null,
      hours_since_publish: last ? Math.round((Date.now() - Date.parse(last)) / 3600_000) : null,
      signals_24h: signals.count ?? 0,
      failed_jobs: jobs.count ?? 0,
    };
  } catch (err) {
    db = { ok: false, error: err instanceof Error ? err.message : 'unknown' };
  }

  const healthy = env.supabase_service_role && (env.gemini || env.openai) && db.ok;

  return NextResponse.json(
    { healthy, env, db, write_chain: chainFor('write'), at: new Date().toISOString() },
    { status: healthy ? 200 : 503, headers: { 'cache-control': 'no-store' } },
  );
}
