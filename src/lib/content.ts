import { createClient } from '@supabase/supabase-js';
import type { Article, ArticleSource, DbArticleRow, DbGuideRow, Locale, Section } from '@/types';

// ─── Supabase client (server-side, uses anon key — RLS handles access) ────
function getClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error('Supabase env vars not configured');
  return createClient(url, key, { auth: { persistSession: false } });
}

function isConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

// Map 'en' locale to 'tr' for content queries (fallback until English content exists)
function contentLocale(locale: Locale): string {
  return locale === 'en' ? 'en' : locale;
}

// ─── Estimate reading time from HTML content ──────────────────────────────
function estimateReadingTime(html: string): number {
  const text = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const words = text.split(' ').filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 220));
}

// ─── Convert articles table row → Article ────────────────────────────────
function dbArticleToArticle(
  row: DbArticleRow,
  translations: Partial<Record<Locale, string>> = {}
): Article {
  return {
    id: row.id,
    frontmatter: {
      title: row.title,
      description: row.summary,
      publishedAt: row.published_at ?? row.created_at,
      updatedAt: row.updated_at !== row.created_at ? row.updated_at : undefined,
      author: row.author_name,
      category: row.category ?? '',
      tags: row.tags ?? [],
      cover: row.cover_url,
      coverAlt: row.cover_alt,
      featured: false,
      draft: row.status !== 'published',
      locale: row.locale,
      slug: row.slug,
      translations,
      keywords: row.tags ?? [],
      trust_label: row.trust_label,
    },
    content: '',
    contentHtml: row.body_html ?? '',
    readingTime: estimateReadingTime(row.body_html ?? ''),
    section: 'news',
    sources: row.article_sources ?? [],
  };
}

// ─── Convert guides table row → Article ──────────────────────────────────
function dbGuideToArticle(
  row: DbGuideRow,
  translations: Partial<Record<Locale, string>> = {}
): Article {
  return {
    id: row.id,
    frontmatter: {
      title: row.title,
      description: row.summary,
      publishedAt: row.published_at ?? row.created_at,
      updatedAt: row.updated_at !== row.created_at ? row.updated_at : undefined,
      author: 'GTAViceNews',
      category: row.category ?? row.game_tag ?? '',
      tags: [row.game_tag, row.category, row.difficulty].filter(Boolean) as string[],
      cover: row.cover_url,
      coverAlt: row.cover_alt,
      featured: false,
      draft: row.status !== 'published',
      locale: row.locale,
      slug: row.slug,
      translations,
      keywords: [row.game_tag],
      game_tag: row.game_tag,
      difficulty: row.difficulty,
    },
    content: '',
    contentHtml: row.body_html ?? '',
    readingTime: estimateReadingTime(row.body_html ?? ''),
    section: 'guides',
  };
}

// ─── Sibling locales for hreflang ─────────────────────────────────────────
// Every article is published in all four locales under one translation_group
// (see pipeline/publisher.ts). Without reading it back the four language
// versions go out with no <link rel="alternate" hreflang>, so search engines
// treat them as unrelated near-duplicates and pick one to rank — usually not
// the one matching the reader's language.
async function fetchTranslations(
  table: 'articles' | 'guides',
  group: string | undefined | null,
  selfLocale: Locale,
  selfSlug: string
): Promise<Partial<Record<Locale, string>>> {
  const map: Partial<Record<Locale, string>> = { [selfLocale]: selfSlug };
  if (!group) return map;

  const { data } = await getClient()
    .from(table)
    .select('locale,slug')
    .eq('translation_group', group)
    .eq('status', 'published');

  for (const row of (data ?? []) as Array<{ locale: string; slug: string }>) {
    if (row.locale && row.slug) map[row.locale as Locale] = row.slug;
  }
  return map;
}

// ─── Public API ───────────────────────────────────────────────────────────

export async function getArticlesByLocale(section: Section, locale: Locale): Promise<Article[]> {
  if (!isConfigured()) return [];
  const sb = getClient();

  if (section === 'news') {
    const { data, error } = await sb
      .from('articles')
      .select('*')
      .eq('locale', locale)
      .eq('status', 'published')
      .order('published_at', { ascending: false });

    if (error || !data) return [];
    return (data as DbArticleRow[]).map((row) => dbArticleToArticle(row));
  }

  const { data, error } = await sb
    .from('guides')
    .select('*')
    .eq('locale', locale)
    .eq('status', 'published')
    .order('published_at', { ascending: false });

  if (error || !data) return [];
  return (data as DbGuideRow[]).map((row) => dbGuideToArticle(row));
}

export async function getArticleBySlug(
  section: Section,
  locale: Locale,
  slug: string
): Promise<Article | null> {
  if (!isConfigured()) return null;
  const sb = getClient();

  if (section === 'news') {
    const { data, error } = await sb
      .from('articles')
      .select('*, article_sources(id, source_name, source_url, source_date, sort_order)')
      .eq('locale', locale)
      .eq('slug', slug)
      .eq('status', 'published')
      .single();

    if (error || !data) return null;
    const row = data as DbArticleRow;
    return dbArticleToArticle(
      row,
      await fetchTranslations('articles', row.translation_group, locale, slug)
    );
  }

  const { data, error } = await sb
    .from('guides')
    .select('*')
    .eq('locale', locale)
    .eq('slug', slug)
    .eq('status', 'published')
    .single();

  if (error || !data) return null;
  const guide = data as DbGuideRow;
  return dbGuideToArticle(
    guide,
    await fetchTranslations('guides', guide.translation_group, locale, slug)
  );
}

export async function getFeaturedArticle(locale: Locale): Promise<Article | null> {
  if (!isConfigured()) return null;
  const sb = getClient();

  // Prefer official trust_label, then any published article
  const { data } = await sb
    .from('articles')
    .select('*')
    .eq('locale', locale)
    .eq('status', 'published')
    .order('published_at', { ascending: false })
    .limit(6);

  if (!data?.length) return null;

  const official = (data as DbArticleRow[]).find(a => a.trust_label === 'official');
  return dbArticleToArticle(official ?? data[0] as DbArticleRow);
}

export async function getLatestAcrossSections(locale: Locale, limit = 4): Promise<Article[]> {
  const [news, guides] = await Promise.all([
    getArticlesByLocale('news', locale),
    getArticlesByLocale('guides', locale),
  ]);

  return [...news, ...guides]
    .sort((a, b) =>
      new Date(b.frontmatter.publishedAt).getTime() -
      new Date(a.frontmatter.publishedAt).getTime()
    )
    .slice(0, limit);
}

export async function getRelatedArticles(
  section: Section,
  locale: Locale,
  currentSlug: string,
  limit = 3
): Promise<Article[]> {
  const articles = await getArticlesByLocale(section, locale);
  return articles.filter(a => a.frontmatter.slug !== currentSlug).slice(0, limit);
}

export async function getAllSlugs(section: Section): Promise<{ locale: Locale; slug: string }[]> {
  if (!isConfigured()) return [];
  const sb = getClient();
  const table = section === 'news' ? 'articles' : 'guides';

  const { data, error } = await sb
    .from(table)
    .select('locale, slug')
    .eq('status', 'published');

  if (error || !data) return [];
  return data as { locale: Locale; slug: string }[];
}
