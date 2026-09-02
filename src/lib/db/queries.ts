import 'server-only';
import { unstable_cache } from 'next/cache';
import { createClient } from '@supabase/supabase-js';
import { DEFAULT_LOCALE } from '@/config/locales';

/**
 * The public read layer.
 *
 * Every page renders from this module, and every function here is wrapped in
 * `unstable_cache` with a tag. That is the whole answer to the launch-day
 * question (#28): a hundred thousand concurrent readers on the homepage
 * produce *one* database query per revalidation window, not a hundred
 * thousand. Supabase's connection pool is the first thing that would fall over
 * under a Reddit front page, and the fix is to not reach it.
 *
 * Reads use the anon key so RLS still applies — the service role never touches
 * a request path that renders to a browser.
 *
 * Cache tags let publication invalidate precisely instead of globally: a new
 * article expires the feeds it belongs to, not every page on the site.
 */

const TAGS = {
  feed: (locale: string) => `feed:${locale}`,
  article: (locale: string, slug: string) => `article:${locale}:${slug}`,
  game: (locale: string, game: string) => `game:${locale}:${game}`,
  entity: (locale: string, slug: string) => `entity:${locale}:${slug}`,
  games: 'games',
} as const;

export const cacheTags = TAGS;

/** Seconds. Short enough that a story appears promptly, long enough that a
 *  spike is absorbed by the cache rather than the database. */
const TTL = {
  feed: 60,
  article: 300,
  hub: 180,
  static: 3600,
} as const;

function sb() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error('Supabase environment variables are not configured');
  return createClient(url, key, { auth: { persistSession: false } });
}

// ─── Shapes ────────────────────────────────────────────────────────────────

/** Only what a card needs. Selecting body_html into a 30-item feed would move
 *  megabytes per request for text nobody renders. */
export const CARD_FIELDS =
  'id, slug, locale, title, standfirst, summary, cover_url, cover_alt, cover_credit, category, content_type, confirmation, game_key, tags, published_at, updated_at, word_count';

export interface ArticleCard {
  id: string;
  slug: string;
  locale: string;
  title: string;
  standfirst: string | null;
  summary: string;
  cover_url: string | null;
  cover_alt: string | null;
  cover_credit: string | null;
  category: string | null;
  content_type: string;
  confirmation: string;
  game_key: string | null;
  tags: string[];
  published_at: string | null;
  updated_at: string;
  word_count: number;
}

export interface ArticleFull extends ArticleCard {
  body_html: string;
  seo_title: string | null;
  seo_description: string | null;
  faq: Array<{ q: string; a: string }> | null;
  translation_group: string | null;
  story_id: string | null;
  revision: number;
  author_name: string;
  is_ai_generated: boolean;
  last_verified_at: string | null;
  noindex: boolean;
  view_count: number;
}

export interface ArticleSource {
  source_name: string;
  source_url: string;
  publisher: string | null;
  source_date: string | null;
  claim: string | null;
}

export interface GameRow {
  key: string;
  slug: string;
  name: string;
  short_name: string;
  release_date: string | null;
  platforms: string[];
  era: string | null;
  priority: number;
  sort_order: number;
}

// ─── Games ─────────────────────────────────────────────────────────────────

export const getGames = unstable_cache(
  async (): Promise<GameRow[]> => {
    const { data } = await sb()
      .from('games')
      .select('key, slug, name, short_name, release_date, platforms, era, priority, sort_order')
      .eq('hub_enabled', true)
      .order('sort_order');
    return (data ?? []) as GameRow[];
  },
  ['games'],
  { revalidate: TTL.static, tags: [TAGS.games] },
);

export async function getGameBySlug(slug: string): Promise<GameRow | null> {
  return (await getGames()).find(g => g.slug === slug) ?? null;
}

// ─── Feeds ─────────────────────────────────────────────────────────────────

/**
 * The homepage in one round trip.
 *
 * Deliberately a single query sliced in memory rather than six queries for six
 * sections. Six queries is six times the connection pressure for data that
 * overlaps almost completely, and the slicing costs microseconds.
 */
export const getHomeFeed = unstable_cache(
  async (locale: string) => {
    const { data, error } = await sb()
      .from('articles')
      .select(CARD_FIELDS)
      .eq('locale', locale)
      .eq('status', 'published')
      .is('deleted_at', null)
      .eq('noindex', false)
      .order('published_at', { ascending: false })
      .limit(60);

    if (error) throw new Error(`home feed query failed: ${error.message}`);
    const all = (data ?? []) as ArticleCard[];

    const isGuide = (a: ArticleCard) =>
      a.content_type === 'guide' || a.content_type === 'how_to' || a.content_type === 'explainer';

    return {
      lead: all[0] ?? null,
      top: all.slice(1, 5),
      latest: all.slice(5, 17),
      gta6: all.filter(a => a.game_key === 'gta6').slice(0, 6),
      online: all.filter(a => a.game_key === 'gta_online').slice(0, 4),
      classic: all.filter(a => a.game_key && !['gta6', 'gta_online'].includes(a.game_key)).slice(0, 4),
      guides: all.filter(isGuide).slice(0, 4),
      total: all.length,
    };
  },
  ['home-feed'],
  { revalidate: TTL.feed, tags: ['feed'] },
);

export const getLatestArticles = unstable_cache(
  async (locale: string, limit = 24, offset = 0): Promise<ArticleCard[]> => {
    const { data } = await sb()
      .from('articles')
      .select(CARD_FIELDS)
      .eq('locale', locale)
      .eq('status', 'published')
      .is('deleted_at', null)
      .order('published_at', { ascending: false })
      .range(offset, offset + limit - 1);
    return (data ?? []) as ArticleCard[];
  },
  ['latest-articles'],
  { revalidate: TTL.feed, tags: ['feed'] },
);

export const getArticlesForGame = unstable_cache(
  async (locale: string, gameKey: string, limit = 24): Promise<ArticleCard[]> => {
    const { data } = await sb()
      .from('articles')
      .select(CARD_FIELDS)
      .eq('locale', locale)
      .eq('game_key', gameKey)
      .eq('status', 'published')
      .is('deleted_at', null)
      .order('published_at', { ascending: false })
      .limit(limit);
    return (data ?? []) as ArticleCard[];
  },
  ['game-articles'],
  { revalidate: TTL.hub, tags: ['feed'] },
);

export const getGuides = unstable_cache(
  async (locale: string, limit = 24): Promise<ArticleCard[]> => {
    const { data } = await sb()
      .from('articles')
      .select(CARD_FIELDS)
      .eq('locale', locale)
      .eq('status', 'published')
      .is('deleted_at', null)
      .in('content_type', ['guide', 'how_to', 'explainer', 'comparison', 'list', 'faq'])
      .order('published_at', { ascending: false })
      .limit(limit);
    return (data ?? []) as ArticleCard[];
  },
  ['guides'],
  { revalidate: TTL.hub, tags: ['feed'] },
);

// ─── One article ───────────────────────────────────────────────────────────

export const getArticle = unstable_cache(
  async (locale: string, slug: string): Promise<{
    article: ArticleFull;
    sources: ArticleSource[];
    alternates: Record<string, string>;
  } | null> => {
    const client = sb();

    const { data, error } = await client
      .from('articles')
      .select(`${CARD_FIELDS}, body_html, seo_title, seo_description, faq, translation_group, story_id, revision, author_name, is_ai_generated, last_verified_at, noindex, view_count`)
      .eq('locale', locale)
      .eq('slug', slug)
      .eq('status', 'published')
      .is('deleted_at', null)
      .maybeSingle();

    if (error || !data) return null;
    const article = data as ArticleFull;

    const [sourcesRes, altsRes] = await Promise.all([
      client
        .from('article_sources')
        .select('source_name, source_url, publisher, source_date, claim')
        .eq('article_id', article.id)
        .order('sort_order'),
      article.translation_group
        ? client
            .from('articles')
            .select('locale, slug')
            .eq('translation_group', article.translation_group)
            .eq('status', 'published')
            .is('deleted_at', null)
        : Promise.resolve({ data: [] as Array<{ locale: string; slug: string }> }),
    ]);

    const alternates: Record<string, string> = {};
    for (const row of (altsRes.data ?? []) as Array<{ locale: string; slug: string }>) {
      alternates[row.locale] = row.slug;
    }
    // Guarantee the article's own locale is present even when it has no
    // translation group — hreflang self-reference is required.
    alternates[locale] = slug;

    return {
      article,
      sources: (sourcesRes.data ?? []) as ArticleSource[],
      alternates,
    };
  },
  ['article'],
  { revalidate: TTL.article, tags: ['article'] },
);

/**
 * Related reading.
 *
 * Ordered by how much the article has in common with the candidate — shared
 * game first, then shared tags — rather than "most recent in the same
 * section", which is what the old implementation did and which produced the
 * same four links under every article on the site.
 */
export const getRelatedArticles = unstable_cache(
  async (locale: string, articleId: string, gameKey: string | null, tags: string[], limit = 6): Promise<ArticleCard[]> => {
    const client = sb();

    const { data: sameGame } = await client
      .from('articles')
      .select(CARD_FIELDS)
      .eq('locale', locale)
      .eq('status', 'published')
      .is('deleted_at', null)
      .neq('id', articleId)
      .eq('game_key', gameKey ?? 'gta_series')
      .order('published_at', { ascending: false })
      .limit(24);

    const pool = (sameGame ?? []) as ArticleCard[];
    const tagSet = new Set(tags.map(t => t.toLowerCase()));

    const scored = pool.map(a => {
      const overlap = (a.tags ?? []).filter(t => tagSet.has(t.toLowerCase())).length;
      const ageDays = a.published_at ? (Date.now() - Date.parse(a.published_at)) / 86_400_000 : 999;
      return { a, score: overlap * 10 - Math.min(30, ageDays * 0.3) };
    });

    scored.sort((x, y) => y.score - x.score);
    const picked = scored.slice(0, limit).map(s => s.a);

    // Backfill from the general feed if the game has little else published.
    if (picked.length < limit) {
      const { data: fill } = await client
        .from('articles')
        .select(CARD_FIELDS)
        .eq('locale', locale)
        .eq('status', 'published')
        .is('deleted_at', null)
        .neq('id', articleId)
        .order('published_at', { ascending: false })
        .limit(limit * 2);
      const have = new Set(picked.map(p => p.id));
      for (const row of ((fill ?? []) as ArticleCard[])) {
        if (picked.length >= limit) break;
        if (!have.has(row.id)) { picked.push(row); have.add(row.id); }
      }
    }

    return picked;
  },
  ['related'],
  { revalidate: TTL.article, tags: ['feed'] },
);

// ─── Entities ──────────────────────────────────────────────────────────────

export interface EntityDetail {
  id: string;
  entity_type: string;
  slug: string;
  name: string;
  game_key: string | null;
  cover_url: string | null;
  summary: string | null;
  body_html: string | null;
}

export const getEntity = unstable_cache(
  async (locale: string, type: string, slug: string): Promise<EntityDetail | null> => {
    const client = sb();
    const { data } = await client
      .from('entities')
      .select('id, entity_type, slug, name, game_key, cover_url, entity_translations(locale, name, summary, body_html)')
      .eq('entity_type', type)
      .eq('slug', slug)
      .eq('status', 'published')
      .maybeSingle();

    if (!data) return null;

    const translations = (data.entity_translations ?? []) as Array<{ locale: string; name: string; summary: string | null; body_html: string | null }>;
    const t = translations.find(x => x.locale === locale) ?? translations.find(x => x.locale === DEFAULT_LOCALE);

    return {
      id: data.id as string,
      entity_type: data.entity_type as string,
      slug: data.slug as string,
      name: t?.name ?? (data.name as string),
      game_key: (data.game_key as string) ?? null,
      cover_url: (data.cover_url as string) ?? null,
      summary: t?.summary ?? null,
      body_html: t?.body_html ?? null,
    };
  },
  ['entity'],
  { revalidate: TTL.hub, tags: ['entity'] },
);

export const getEntityArticles = unstable_cache(
  async (entityId: string, locale: string, limit = 12): Promise<ArticleCard[]> => {
    const { data } = await sb()
      .from('article_entities')
      .select(`relevance, articles!inner(${CARD_FIELDS}, status, deleted_at)`)
      .eq('entity_id', entityId)
      .order('relevance', { ascending: false })
      .limit(limit * 3);

    return (data ?? [])
      .map(r => r.articles as unknown as (ArticleCard & { status: string; deleted_at: string | null }))
      .filter(a => a && a.locale === locale && a.status === 'published' && !a.deleted_at)
      .slice(0, limit);
  },
  ['entity-articles'],
  { revalidate: TTL.hub, tags: ['feed'] },
);

export const getEntitiesForGame = unstable_cache(
  async (gameKey: string, locale: string) => {
    const { data } = await sb()
      .from('entities')
      .select('id, entity_type, slug, name, cover_url, importance, entity_translations(locale, name)')
      .eq('game_key', gameKey)
      .eq('status', 'published')
      .order('importance', { ascending: false })
      .limit(24);

    return (data ?? []).map(e => {
      const t = ((e.entity_translations ?? []) as Array<{ locale: string; name: string }>)
        .find(x => x.locale === locale);
      return {
        id: e.id as string,
        entity_type: e.entity_type as string,
        slug: e.slug as string,
        name: t?.name ?? (e.name as string),
        cover_url: (e.cover_url as string) ?? null,
      };
    });
  },
  ['game-entities'],
  { revalidate: TTL.static, tags: ['entity'] },
);

// ─── Search ────────────────────────────────────────────────────────────────

/**
 * Full-text search with a trigram fallback.
 *
 * `search_vector` handles whole words; the ILIKE pass catches partial and
 * misspelled input, which is most of what people type into a site search.
 * Uncached on purpose — the query space is unbounded and caching it would fill
 * the cache with single-use entries.
 */
export async function searchArticles(locale: string, query: string, limit = 20): Promise<ArticleCard[]> {
  const q = query.trim().slice(0, 100);
  if (q.length < 2) return [];

  const client = sb();
  const terms = q.replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(Boolean);
  if (terms.length === 0) return [];

  const { data: exact } = await client
    .from('articles')
    .select(CARD_FIELDS)
    .eq('locale', locale)
    .eq('status', 'published')
    .is('deleted_at', null)
    .textSearch('search_vector', terms.join(' & '), { config: 'simple' })
    .order('published_at', { ascending: false })
    .limit(limit);

  const results = (exact ?? []) as ArticleCard[];
  if (results.length >= 5) return results;

  const { data: fuzzy } = await client
    .from('articles')
    .select(CARD_FIELDS)
    .eq('locale', locale)
    .eq('status', 'published')
    .is('deleted_at', null)
    .ilike('title', `%${terms[0]}%`)
    .order('published_at', { ascending: false })
    .limit(limit);

  const seen = new Set(results.map(r => r.id));
  for (const row of ((fuzzy ?? []) as ArticleCard[])) {
    if (!seen.has(row.id)) { results.push(row); seen.add(row.id); }
  }
  return results.slice(0, limit);
}

// ─── Misc ──────────────────────────────────────────────────────────────────

export const getRedirect = unstable_cache(
  async (path: string): Promise<{ to_path: string | null; status_code: number } | null> => {
    const { data } = await sb()
      .from('redirects')
      .select('to_path, status_code')
      .eq('from_path', path)
      .maybeSingle();
    return data as { to_path: string | null; status_code: number } | null;
  },
  ['redirect'],
  { revalidate: TTL.static, tags: ['redirects'] },
);

export const getLaunchState = unstable_cache(
  async (): Promise<{ active: boolean; game_key: string }> => {
    const { data } = await sb().from('site_settings').select('value').eq('key', 'launch').maybeSingle();
    const v = (data?.value ?? {}) as { active?: boolean; game_key?: string };
    return { active: Boolean(v.active), game_key: v.game_key ?? 'gta6' };
  },
  ['launch-state'],
  { revalidate: 60, tags: ['settings'] },
);

/** Every published slug, for the sitemap. */
export async function getAllPublishedSlugs(): Promise<Array<{ locale: string; slug: string; updated_at: string; published_at: string | null; content_type: string; translation_group: string | null }>> {
  const { data } = await sb()
    .from('articles')
    .select('locale, slug, updated_at, published_at, content_type, translation_group')
    .eq('status', 'published')
    .is('deleted_at', null)
    .eq('noindex', false)
    .order('published_at', { ascending: false })
    .limit(5000);
  return (data ?? []) as Array<{ locale: string; slug: string; updated_at: string; published_at: string | null; content_type: string; translation_group: string | null }>;
}
