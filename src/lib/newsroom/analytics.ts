/**
 * The performance feedback loop.
 *
 * View counts live on `articles.view_count` (incremented by the page itself)
 * and are rolled up here into daily `page_metrics` rows. That daily series is
 * what lets the site answer questions a running total cannot: what is trending
 * *now*, which topic clusters earn their keep, and which high-traffic pages
 * are carrying stale facts and should be refreshed first (#35, #116, #138).
 *
 * Everything here is derived from real traffic. Nothing on the site displays
 * an invented "readers online" number, and nothing here manufactures one (#126).
 */

import { createAdminClient } from '../supabase/admin';
import { logInfo } from './log';

export interface RollupResult { rows: number; day: string }

/**
 * Snapshot today's view counts as a daily delta.
 *
 * `view_count` is cumulative, so the day's traffic is the difference against
 * the running total already recorded. Re-running the rollup on the same day
 * overwrites rather than accumulates, which keeps it safe to call repeatedly.
 */
export async function rollupPageMetrics(): Promise<RollupResult> {
  const sb = createAdminClient();
  const day = new Date().toISOString().slice(0, 10);

  const { data: articles } = await sb
    .from('articles')
    .select('id, slug, locale, game_key, view_count')
    .eq('status', 'published')
    .is('deleted_at', null)
    .gt('view_count', 0)
    .order('view_count', { ascending: false })
    .limit(500);

  if (!articles?.length) return { rows: 0, day };

  // Everything recorded for these articles before today.
  const { data: priorRows } = await sb
    .from('page_metrics')
    .select('article_id, views')
    .in('article_id', articles.map(a => a.id))
    .lt('day', day);

  const prior = new Map<string, number>();
  for (const row of priorRows ?? []) {
    const id = row.article_id as string;
    prior.set(id, (prior.get(id) ?? 0) + (row.views as number));
  }

  const rows = articles.map(a => ({
    path: `/${a.locale}/news/${a.slug}`,
    day,
    locale: a.locale as string,
    game_key: (a.game_key as string) ?? null,
    article_id: a.id as string,
    views: Math.max(0, (a.view_count as number) - (prior.get(a.id as string) ?? 0)),
    uniques: 0,
  }));

  const { error } = await sb.from('page_metrics').upsert(rows, { onConflict: 'path,day' });
  if (error) throw new Error(`page_metrics rollup failed: ${error.message}`);

  await logInfo('analytics', `rolled up ${rows.length} article metrics`, { day });
  return { rows: rows.length, day };
}

/**
 * Trending: velocity, not volume.
 *
 * An article published a year ago with 50,000 lifetime views is not trending;
 * one published this morning gaining views quickly is. Recent daily views are
 * divided by age so a genuinely rising story outranks an old accumulator.
 */
export async function trendingArticles(locale: string, limit = 6) {
  const sb = createAdminClient();
  const since = new Date(Date.now() - 3 * 86_400_000).toISOString().slice(0, 10);

  const { data } = await sb
    .from('page_metrics')
    .select('article_id, views, day, articles!inner(id, slug, title, standfirst, summary, cover_url, cover_alt, published_at, locale, game_key, status, deleted_at)')
    .eq('locale', locale)
    .gte('day', since)
    .limit(400);

  const scored = new Map<string, { score: number; article: Record<string, unknown> }>();

  for (const row of data ?? []) {
    const article = row.articles as unknown as Record<string, unknown>;
    if (!article || article.status !== 'published' || article.deleted_at) continue;

    const ageHours = Math.max(6, (Date.now() - Date.parse(article.published_at as string)) / 3600_000);
    // Gravity of 0.6: recency matters but does not completely erase a strong
    // two-day-old story the way a linear decay would.
    const score = (row.views as number) / Math.pow(ageHours, 0.6);

    const existing = scored.get(article.id as string);
    scored.set(article.id as string, {
      score: (existing?.score ?? 0) + score,
      article,
    });
  }

  return [...scored.values()]
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(s => s.article);
}

/**
 * Which topic clusters actually earn traffic — the signal the editorial
 * planner uses to weight what gets written next (#35).
 */
export async function gamePerformance(days = 30): Promise<Array<{ gameKey: string; views: number; articles: number; viewsPerArticle: number }>> {
  const sb = createAdminClient();
  const since = new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 10);

  const { data } = await sb
    .from('page_metrics')
    .select('game_key, views, article_id')
    .gte('day', since);

  const byGame = new Map<string, { views: number; articles: Set<string> }>();
  for (const row of data ?? []) {
    const key = (row.game_key as string) ?? 'unknown';
    const entry = byGame.get(key) ?? { views: 0, articles: new Set<string>() };
    entry.views += row.views as number;
    if (row.article_id) entry.articles.add(row.article_id as string);
    byGame.set(key, entry);
  }

  return [...byGame.entries()]
    .map(([gameKey, v]) => ({
      gameKey,
      views: v.views,
      articles: v.articles.size,
      viewsPerArticle: v.articles.size ? Math.round(v.views / v.articles.size) : 0,
    }))
    .sort((a, b) => b.views - a.views);
}

/** High-traffic pages whose facts are overdue a recheck. */
export async function staleHighTraffic(limit = 10) {
  const { data } = await createAdminClient()
    .from('articles')
    .select('id, title, slug, locale, view_count, decay_due_at, last_verified_at')
    .eq('status', 'published')
    .is('deleted_at', null)
    .lte('decay_due_at', new Date().toISOString())
    .order('view_count', { ascending: false })
    .limit(limit);
  return data ?? [];
}
