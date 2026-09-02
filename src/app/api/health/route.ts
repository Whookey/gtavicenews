import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { chainFor, parkedModelReport } from '@/lib/ai/provider';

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

export async function GET(req: Request) {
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

  // A live probe of each provider, only when explicitly asked for. A key can
  // be present and still be rejected — which is exactly what happened here,
  // and "present" alone would have reported healthy throughout.
  let providers: Record<string, unknown> | undefined;
  if (new URL(req.url).searchParams.get('probe') === '1') {
    providers = await probeProviders();
  }

  const healthy = env.supabase_service_role && (env.gemini || env.openai) && db.ok;

  return NextResponse.json(
    {
      healthy,
      env,
      db,
      providers,
      write_chain: chainFor('write'),
      // Which models are currently stood down for quota. Empty is normal;
      // a chain that is entirely parked explains a slow newsroom without
      // needing to read logs.
      parked_models: parkedModelReport(),
      at: new Date().toISOString(),
    },
    { status: healthy ? 200 : 503, headers: { 'cache-control': 'no-store' } },
  );
}

async function probeProviders(): Promise<Record<string, unknown>> {
  const out: Record<string, unknown> = {};

  if (process.env.GEMINI_API_KEY) {
    // Probe the model the newsroom actually writes with, not a cheap one.
    //
    // This used to hardcode gemini-3.1-flash-lite, which is the most
    // generously quota'd model in the chain and was the last one still
    // answering when the other three were exhausted for the day. So the probe
    // reported gemini healthy through the exact outage it existed to catch,
    // while every article walked into three 429s before reaching anything
    // that worked.
    //
    // The first model in the write chain is the one whose failure costs
    // something, so that is what gets asked.
    const writeModel = chainFor('write')
      .find(ref => ref.startsWith('gemini/'))
      ?.split('/')[1] ?? 'gemini-3.1-flash-lite';

    out.gemini = await probe(
      `https://generativelanguage.googleapis.com/v1beta/models/${writeModel}:generateContent?key=${process.env.GEMINI_API_KEY}`,
      { 'content-type': 'application/json' },
      { contents: [{ parts: [{ text: 'ok' }] }], generationConfig: { maxOutputTokens: 5 } },
    );
    (out.gemini as Record<string, unknown>).model = writeModel;
  }

  if (process.env.OPENAI_API_KEY) {
    out.openai = await probe(
      'https://api.openai.com/v1/chat/completions',
      { 'content-type': 'application/json', authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
      { model: 'gpt-4.1-mini', messages: [{ role: 'user', content: 'ok' }], max_tokens: 5 },
    );
  }

  // A provider that answers on its cheapest model but not on the one the
  // newsroom uses is not "up", so say which model was asked.

  return out;
}

async function probe(url: string, headers: Record<string, string>, body: unknown) {
  try {
    const res = await fetch(url, {
      method: 'POST', headers, body: JSON.stringify(body),
      signal: AbortSignal.timeout(20_000),
    });
    if (res.ok) return { ok: true, status: 200 };
    const text = await res.text();
    // The first line of the error is the useful part; the rest is a doc link.
    return { ok: false, status: res.status, error: text.slice(0, 180) };
  } catch (err) {
    return { ok: false, status: 0, error: err instanceof Error ? err.message : 'unknown' };
  }
}
