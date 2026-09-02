/**
 * Production audit.
 *
 * One script rather than the eleven separate `audit-*.ts` files V1 accumulated,
 * because they were never all run and each checked one thing in isolation. This
 * checks what would actually make the site fail, and exits non-zero when
 * something needs a human.
 *
 *   npx tsx scripts/audit.ts
 */

import './_env';
import { createAdminClient } from '../src/lib/supabase/admin';
import { queueHealth } from '../src/lib/newsroom/jobs';
import { usageSummary } from '../src/lib/ai/usage';
import { chainFor } from '../src/lib/ai/provider';
import { LOCALES } from '../src/config/locales';

const sb = createAdminClient();

let failures = 0;
let warnings = 0;

function pass(label: string, detail = '') { console.log(`  PASS  ${label}${detail ? ' — ' + detail : ''}`); }
function warn(label: string, detail = '') { warnings++; console.log(`  WARN  ${label}${detail ? ' — ' + detail : ''}`); }
function fail(label: string, detail = '') { failures++; console.log(`  FAIL  ${label}${detail ? ' — ' + detail : ''}`); }
function section(name: string) { console.log(`\n── ${name} ${'─'.repeat(Math.max(0, 56 - name.length))}`); }

async function main() {
  console.log('GTAViceNews production audit');

  // ─── Freshness: the metric that actually matters ───────────────────────
  section('Freshness');
  const { data: latest } = await sb
    .from('articles').select('published_at, title')
    .eq('locale', 'en').eq('status', 'published').is('deleted_at', null)
    .order('published_at', { ascending: false }).limit(1);

  const last = latest?.[0]?.published_at as string | undefined;
  const hours = last ? (Date.now() - Date.parse(last)) / 3600_000 : Infinity;

  if (!Number.isFinite(hours)) fail('nothing published', 'the newsroom has never published');
  else if (hours > 24) fail('stale', `${Math.round(hours)}h since last publish`);
  else if (hours > 12) warn('slowing', `${Math.round(hours)}h since last publish`);
  else pass('recent', `${Math.round(hours)}h since last publish`);

  // ─── Sources ───────────────────────────────────────────────────────────
  section('Sources');
  const { data: sources } = await sb
    .from('news_sources').select('key, name, is_active, fail_streak, last_ok_at, last_error');

  const active = (sources ?? []).filter(s => s.is_active);

  // Judged on how long since the source last worked, not on the streak.
  //
  // The streak is a poor clock. The poller backs off geometrically, so four
  // consecutive failures can mean anything from twenty minutes to half a day
  // depending on where in the backoff it is — and a four-failure streak was
  // reported as a hard FAIL. That fired the first time YouTube's feed
  // endpoint had a bad hour, which is a third-party outage the backoff exists
  // to absorb, not a fault on this side.
  //
  // What actually matters is whether a source has stopped delivering. Under
  // an hour is noise. A day is a feed that has moved or been withdrawn, and
  // somebody has to go and look.
  const hoursSince = (iso: string | null) =>
    iso ? (Date.now() - Date.parse(iso)) / 3_600_000 : Infinity;

  const dead = active.filter(s => s.last_ok_at && hoursSince(s.last_ok_at as string) >= 24);
  const struggling = active.filter(
    s => (s.fail_streak as number) >= 3 && !dead.includes(s),
  );
  const neverOk = active.filter(s => !s.last_ok_at);

  if (active.length === 0) fail('no active sources');
  else pass('active sources', String(active.length));

  for (const s of dead) {
    fail(`source ${s.key}`, `nothing for ${Math.round(hoursSince(s.last_ok_at as string))}h — ${(s.last_error ?? '').slice(0, 60)}`);
  }
  for (const s of struggling) {
    warn(`source ${s.key}`, `${s.fail_streak} failures, last ok ${Math.round(hoursSince(s.last_ok_at as string))}h ago — ${(s.last_error ?? '').slice(0, 50)}`);
  }
  for (const s of neverOk) warn(`source ${s.key}`, 'never succeeded');
  if (dead.length === 0 && struggling.length === 0 && neverOk.length === 0) {
    pass('all sources healthy');
  }

  // ─── Pipeline throughput ───────────────────────────────────────────────
  section('Pipeline');
  const since = new Date(Date.now() - 86_400_000).toISOString();
  const [{ count: signals }, { count: stories }, { count: published }] = await Promise.all([
    sb.from('signals').select('*', { count: 'exact', head: true }).gte('retrieved_at', since),
    sb.from('stories').select('*', { count: 'exact', head: true }).gte('first_seen_at', since),
    sb.from('articles').select('*', { count: 'exact', head: true })
      .eq('locale', 'en').eq('status', 'published').gte('published_at', since),
  ]);

  if ((signals ?? 0) === 0) fail('no signals in 24h', 'monitoring is not running');
  else pass('signals 24h', String(signals));
  pass('stories 24h', String(stories ?? 0));
  if ((published ?? 0) === 0 && (stories ?? 0) > 5) warn('nothing published', 'stories exist but none cleared the bar');
  else pass('published 24h', String(published ?? 0));

  const queue = await queueHealth();
  if (queue.failed > 5) fail('failed jobs', String(queue.failed));
  else if (queue.failed > 0) warn('failed jobs', String(queue.failed));
  else pass('job queue', `${queue.queued} queued, ${queue.completedLastHour} done in 1h`);

  // ─── Content integrity ─────────────────────────────────────────────────
  section('Content');
  const { data: articles } = await sb
    .from('articles')
    .select('id, locale, slug, title, word_count, cover_url, seo_description, translation_group')
    .eq('status', 'published').is('deleted_at', null).limit(2000);

  const rows = articles ?? [];
  pass('published articles', String(rows.length));

  // Sourcing: the invariant the whole system rests on.
  //
  // Paginated, because `.limit(10000)` does not do what it looks like it does.
  // PostgREST caps a response at its own max-rows setting regardless of the
  // limit asked for, so this quietly returned the first 1,000 of 1,195 source
  // rows and reported 21 perfectly well-sourced articles as having no sources
  // at all. An audit that cries wolf about its own most important invariant is
  // worse than one that does not check it, because you learn to scroll past
  // the failure.
  const sourced = new Set<string>();
  for (let from = 0; ; from += 1000) {
    const { data: page } = await sb
      .from('article_sources')
      .select('article_id')
      .range(from, from + 999);
    if (!page?.length) break;
    for (const r of page) sourced.add(r.article_id as string);
    if (page.length < 1000) break;
  }
  const unsourced = rows.filter(a => !sourced.has(a.id as string));
  if (unsourced.length > 0) fail('articles with no sources', `${unsourced.length} rows`);
  else pass('every article has a source chain');

  const slugCollisions = new Map<string, number>();
  for (const a of rows) {
    const key = `${a.locale}:${a.slug}`;
    slugCollisions.set(key, (slugCollisions.get(key) ?? 0) + 1);
  }
  const dupes = [...slugCollisions.entries()].filter(([, n]) => n > 1);
  if (dupes.length > 0) fail('duplicate slugs', dupes.map(([k]) => k).join(', '));
  else pass('slugs unique per locale');

  const timestamped = rows.filter(a => /-[a-z0-9]{7,}$/.test(a.slug as string) && /\d/.test((a.slug as string).slice(-8)));
  if (timestamped.length > 0) warn('legacy timestamped slugs', `${timestamped.length} rows from V1`);

  const noCover = rows.filter(a => !a.cover_url);
  if (noCover.length > rows.length * 0.5) warn('articles without a cover image', `${noCover.length}/${rows.length}`);
  else pass('cover images', `${rows.length - noCover.length}/${rows.length}`);

  const noDesc = rows.filter(a => !a.seo_description);
  if (noDesc.length > 0) warn('missing meta description', `${noDesc.length} rows`);
  else pass('meta descriptions present');

  // ─── Translation coverage ──────────────────────────────────────────────
  section('Translations');
  const groups = new Map<string, Set<string>>();
  for (const a of rows) {
    const g = a.translation_group as string | null;
    if (!g) continue;
    if (!groups.has(g)) groups.set(g, new Set());
    groups.get(g)!.add(a.locale as string);
  }
  const expected = LOCALES.length;
  const incomplete = [...groups.values()].filter(s => s.size < expected);
  const coverage = groups.size > 0 ? Math.round((1 - incomplete.length / groups.size) * 100) : 0;

  if (groups.size === 0) warn('no translation groups');
  else if (coverage < 60) fail('translation coverage', `${coverage}% of stories in all ${expected} languages`);
  else if (coverage < 90) warn('translation coverage', `${coverage}%`);
  else pass('translation coverage', `${coverage}%`);

  // ─── Providers ─────────────────────────────────────────────────────────
  section('AI providers');
  const hasGemini = Boolean(process.env.GEMINI_API_KEY);
  const hasOpenAI = Boolean(process.env.OPENAI_API_KEY);
  if (!hasGemini && !hasOpenAI) fail('no provider configured');
  else if (!hasGemini || !hasOpenAI) warn('single provider', 'no cross-provider fallback');
  else pass('two providers configured');
  pass('write chain', chainFor('write').join(' → '));

  const usage = await usageSummary(24);
  pass('AI spend 24h', `$${usage.costUsd.toFixed(4)} over ${usage.calls} calls`);
  if (usage.calls > 0 && usage.failures / usage.calls > 0.3) {
    warn('high model failure rate', `${usage.failures}/${usage.calls}`);
  }

  // ─── Security ──────────────────────────────────────────────────────────
  section('Security');
  for (const key of ['CRON_SECRET', 'ADMIN_SECRET', 'ADMIN_PASSWORD']) {
    const v = process.env[key];
    if (!v) fail(`${key} not set`);
    else if (v.length < 16) warn(`${key} is short`, `${v.length} chars`);
    else pass(`${key} set`);
  }
  if (process.env.NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY) {
    fail('service role key exposed as NEXT_PUBLIC_', 'rotate it immediately');
  } else {
    pass('service role key not public');
  }

  // ─── Redirects ─────────────────────────────────────────────────────────
  section('Redirects');
  const { count: redirects } = await sb.from('redirects').select('*', { count: 'exact', head: true });
  if ((redirects ?? 0) === 0) warn('no redirect map');
  else pass('redirect rules', String(redirects));

  // ─── Result ────────────────────────────────────────────────────────────
  console.log(`\n${'═'.repeat(60)}`);
  console.log(`${failures} failures, ${warnings} warnings`);
  process.exit(failures > 0 ? 1 : 0);
}

main().catch(e => { console.error('audit crashed:', e); process.exit(1); });
