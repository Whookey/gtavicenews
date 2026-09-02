import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/config/site';
import { LOCALES } from '@/config/locales';
import { getAllPublishedSlugs, getGames } from '@/lib/db/queries';
import { createClient } from '@supabase/supabase-js';

/**
 * The sitemap.
 *
 * Rebuilt hourly rather than frozen at build time. The newsroom publishes
 * continuously while Netlify only rebuilds on a push, so a build-time sitemap
 * silently stops listing new articles — and keeps listing deleted ones — until
 * someone happens to deploy.
 *
 * Only indexable canonical content goes in. No search pages, no paginated
 * duplicates, no empty section indexes. A sitemap that lists pages we would
 * rather Google ignored is worse than a smaller one (#55).
 */
export const revalidate = 3600;

function sb() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const entries: MetadataRoute.Sitemap = [];

  const [games, articles] = await Promise.all([
    getGames().catch(() => []),
    getAllPublishedSlugs().catch(() => []),
  ]);

  // Which locales actually have articles. Submitting /de/news when nothing is
  // published in German invites the crawler to index an empty listing.
  const populated = new Set(articles.map(a => a.locale));

  /**
   * hreflang for a path that is identical in every language.
   *
   * Sections, policy pages, game hubs and entity pages share their path
   * across locales, so their alternates are that path under each populated
   * code. Only populated locales are listed: advertising a translation that
   * does not exist is the most common way to get an hreflang set rejected
   * wholesale, and a rejected set helps nobody.
   */
  const samePathAlternates = (path: string) => ({
    languages: Object.fromEntries(
      LOCALES.filter(l => populated.has(l.code)).map(l => [l.hreflang, `${SITE_URL}/${l.code}${path}`]),
    ),
  });

  /**
   * hreflang for articles, which cannot use the path trick.
   *
   * Every locale has its own slug — the Turkish edition of "GTA 6 vs GTA 5"
   * lives at /tr/news/gta-6-ile-gta-5-karsilastirmasi-neler-degisti — so the
   * siblings have to be looked up rather than derived. translation_group is
   * what ties them together.
   *
   * The <link> tags on each page already carry this. Repeating it here is not
   * redundancy for its own sake: sitemap annotations are the form Google
   * processes most reliably at scale, and only 16 of 456 URLs carried any
   * before this — the locale homepages, and nothing else.
   */
  const byGroup = new Map<string, Array<{ locale: string; slug: string }>>();
  for (const a of articles) {
    if (!a.translation_group) continue;
    const list = byGroup.get(a.translation_group) ?? [];
    list.push({ locale: a.locale, slug: a.slug });
    byGroup.set(a.translation_group, list);
  }

  const hreflangOf = new Map(LOCALES.map(l => [l.code, l.hreflang]));

  for (const locale of LOCALES) {
    entries.push({
      url: `${SITE_URL}/${locale.code}`,
      lastModified: now,
      changeFrequency: 'hourly',
      priority: 1,
      alternates: { languages: Object.fromEntries(LOCALES.map(l => [l.hreflang, `${SITE_URL}/${l.code}`])) },
    });

    if (!populated.has(locale.code)) continue;

    entries.push(
      { url: `${SITE_URL}/${locale.code}/news`, lastModified: now, changeFrequency: 'hourly', priority: 0.9, alternates: samePathAlternates('/news') },
      { url: `${SITE_URL}/${locale.code}/games`, lastModified: now, changeFrequency: 'weekly', priority: 0.8, alternates: samePathAlternates('/games') },
      { url: `${SITE_URL}/${locale.code}/guides`, lastModified: now, changeFrequency: 'daily', priority: 0.8, alternates: samePathAlternates('/guides') },
      { url: `${SITE_URL}/${locale.code}/about`, lastModified: now, changeFrequency: 'monthly', priority: 0.4, alternates: samePathAlternates('/about') },
      { url: `${SITE_URL}/${locale.code}/editorial-policy`, lastModified: now, changeFrequency: 'monthly', priority: 0.4, alternates: samePathAlternates('/editorial-policy') },
      { url: `${SITE_URL}/${locale.code}/corrections`, lastModified: now, changeFrequency: 'monthly', priority: 0.3, alternates: samePathAlternates('/corrections') },
      { url: `${SITE_URL}/${locale.code}/contact`, lastModified: now, changeFrequency: 'yearly', priority: 0.3, alternates: samePathAlternates('/contact') },
      { url: `${SITE_URL}/${locale.code}/privacy`, lastModified: now, changeFrequency: 'yearly', priority: 0.2, alternates: samePathAlternates('/privacy') },
      { url: `${SITE_URL}/${locale.code}/terms`, lastModified: now, changeFrequency: 'yearly', priority: 0.2, alternates: samePathAlternates('/terms') },
    );

    for (const game of games) {
      entries.push({
        url: `${SITE_URL}/${locale.code}/games/${game.slug}`,
        lastModified: now,
        changeFrequency: game.key === 'gta6' ? 'daily' : 'weekly',
        // The GTA VI hub is the page this site is built to rank.
        priority: game.key === 'gta6' ? 0.95 : 0.7,
        alternates: samePathAlternates(`/games/${game.slug}`),
      });
    }
  }

  for (const article of articles) {
    const siblings = article.translation_group ? byGroup.get(article.translation_group) : undefined;
    const languages = siblings && siblings.length > 1
      ? Object.fromEntries(
          siblings
            .map(sib => [hreflangOf.get(sib.locale), `${SITE_URL}/${sib.locale}/news/${sib.slug}`])
            .filter((pair): pair is [string, string] => Boolean(pair[0])),
        )
      : undefined;

    entries.push({
      url: `${SITE_URL}/${article.locale}/news/${article.slug}`,
      lastModified: new Date(article.updated_at),
      changeFrequency: ['news', 'breaking', 'update'].includes(article.content_type) ? 'daily' : 'monthly',
      priority: 0.8,
      ...(languages ? { alternates: { languages } } : {}),
    });
  }

  const client = sb();
  if (client) {
    const { data: entities } = await client
      .from('entities')
      .select('entity_type, slug, updated_at')
      .eq('status', 'published')
      .limit(1000);

    for (const e of entities ?? []) {
      for (const locale of LOCALES) {
        if (!populated.has(locale.code)) continue;
        entries.push({
          url: `${SITE_URL}/${locale.code}/gta/${e.entity_type}/${e.slug}`,
          lastModified: new Date(e.updated_at as string),
          changeFrequency: 'weekly',
          priority: 0.6,
          alternates: samePathAlternates(`/gta/${e.entity_type}/${e.slug}`),
        });
      }
    }
  }

  return entries;
}
