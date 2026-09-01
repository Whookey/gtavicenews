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
      { url: `${SITE_URL}/${locale.code}/news`, lastModified: now, changeFrequency: 'hourly', priority: 0.9 },
      { url: `${SITE_URL}/${locale.code}/games`, lastModified: now, changeFrequency: 'weekly', priority: 0.8 },
      { url: `${SITE_URL}/${locale.code}/guides`, lastModified: now, changeFrequency: 'daily', priority: 0.8 },
      { url: `${SITE_URL}/${locale.code}/about`, lastModified: now, changeFrequency: 'monthly', priority: 0.4 },
      { url: `${SITE_URL}/${locale.code}/editorial-policy`, lastModified: now, changeFrequency: 'monthly', priority: 0.4 },
      { url: `${SITE_URL}/${locale.code}/corrections`, lastModified: now, changeFrequency: 'monthly', priority: 0.3 },
      { url: `${SITE_URL}/${locale.code}/contact`, lastModified: now, changeFrequency: 'yearly', priority: 0.3 },
      { url: `${SITE_URL}/${locale.code}/privacy`, lastModified: now, changeFrequency: 'yearly', priority: 0.2 },
      { url: `${SITE_URL}/${locale.code}/terms`, lastModified: now, changeFrequency: 'yearly', priority: 0.2 },
    );

    for (const game of games) {
      entries.push({
        url: `${SITE_URL}/${locale.code}/games/${game.slug}`,
        lastModified: now,
        changeFrequency: game.key === 'gta6' ? 'daily' : 'weekly',
        // The GTA VI hub is the page this site is built to rank.
        priority: game.key === 'gta6' ? 0.95 : 0.7,
      });
    }
  }

  for (const article of articles) {
    entries.push({
      url: `${SITE_URL}/${article.locale}/news/${article.slug}`,
      lastModified: new Date(article.updated_at),
      changeFrequency: ['news', 'breaking', 'update'].includes(article.content_type) ? 'daily' : 'monthly',
      priority: 0.8,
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
        });
      }
    }
  }

  return entries;
}
