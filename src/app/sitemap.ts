import type { MetadataRoute } from 'next';
import { createClient } from '@supabase/supabase-js';
import { SITE_URL } from '@/lib/seo';
import { routing } from '@/i18n/routing';

function getSB() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

/**
 * Refresh hourly instead of being frozen at build time.
 *
 * Without this the sitemap is prerendered once per deploy and its Supabase
 * reads are served from Next's data cache. The pipeline publishes daily but
 * Netlify only rebuilds on a git push, so a build-time sitemap silently
 * stops listing new articles — and keeps listing deleted ones — until
 * someone happens to push. Verified locally: a stale cache produced a
 * sitemap advertising nine guide URLs that no longer exist.
 */
export const revalidate = 3600;

const LOCALES = routing.locales;

function newsPath(locale: string) {
  return locale === 'tr' ? 'haberler' : locale === 'es' ? 'noticias' : locale === 'de' ? 'nachrichten' : 'news';
}
function guidesPath(locale: string) {
  return locale === 'tr' ? 'rehber' : locale === 'es' ? 'guia' : locale === 'de' ? 'leitfaden' : 'guides';
}
function forumPath(locale: string) { return locale === 'es' ? 'foro' : 'forum'; }
function theoriesPath(locale: string) {
  return locale === 'tr' ? 'teoriler' : locale === 'es' ? 'teorias' : locale === 'de' ? 'theorien' : 'theories';
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const sb = getSB();
  const now = new Date().toISOString();

  // Which sections actually hold something, per locale. Submitting an empty
  // /guides or /forum invites the crawler to index a page with no content on
  // it — the listing pages carry a matching noindex for the same reason
  // (see src/lib/section-index.ts). Both come back the moment content lands.
  const populated = new Set<string>();
  if (sb) {
    const [g, f, t] = await Promise.all([
      sb.from('guides').select('locale').eq('status', 'published'),
      sb.from('forum_threads').select('locale'),
      sb.from('theories').select('locale').eq('status', 'published'),
    ]);
    for (const [key, res] of [['guides', g], ['forum', f], ['theories', t]] as const) {
      // A failed query leaves the section out entirely, so make the reason
      // visible rather than silently shrinking the sitemap.
      if (res.error) console.error(`[sitemap] ${key} count query failed:`, res.error.message);
      for (const row of (res.data ?? []) as Array<{ locale: string }>) populated.add(`${key}:${row.locale}`);
    }
  }

  const staticEntries: MetadataRoute.Sitemap = LOCALES.flatMap(locale => [
    { url: `${SITE_URL}/${locale}`, lastModified: now, changeFrequency: 'daily', priority: 1.0 },
    { url: `${SITE_URL}/${locale}/${newsPath(locale)}`, lastModified: now, changeFrequency: 'hourly', priority: 0.9 },
    ...(populated.has(`guides:${locale}`)
      ? [{ url: `${SITE_URL}/${locale}/${guidesPath(locale)}`, lastModified: now, changeFrequency: 'weekly' as const, priority: 0.8 }]
      : []),
    ...(populated.has(`forum:${locale}`)
      ? [{ url: `${SITE_URL}/${locale}/${forumPath(locale)}`, lastModified: now, changeFrequency: 'hourly' as const, priority: 0.9 }]
      : []),
    ...(populated.has(`theories:${locale}`)
      ? [{ url: `${SITE_URL}/${locale}/${theoriesPath(locale)}`, lastModified: now, changeFrequency: 'daily' as const, priority: 0.85 }]
      : []),
    { url: `${SITE_URL}/${locale}/release-date`, lastModified: now, changeFrequency: 'daily', priority: 0.95 },
    { url: `${SITE_URL}/${locale}/characters`, lastModified: now, changeFrequency: 'weekly', priority: 0.85 },
    { url: `${SITE_URL}/${locale}/map`, lastModified: now, changeFrequency: 'weekly', priority: 0.85 },
    { url: `${SITE_URL}/${locale}/faq`, lastModified: now, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${SITE_URL}/${locale}/leaderboard`, lastModified: now, changeFrequency: 'daily', priority: 0.6 },
    { url: `${SITE_URL}/${locale}/about`, lastModified: now, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${SITE_URL}/${locale}/editorial-policy`, lastModified: now, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${SITE_URL}/${locale}/contact`, lastModified: now, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${SITE_URL}/${locale}/privacy`, lastModified: now, changeFrequency: 'yearly', priority: 0.2 },
    { url: `${SITE_URL}/${locale}/terms`, lastModified: now, changeFrequency: 'yearly', priority: 0.2 },
  ]);

  if (!sb) return staticEntries;

  const [articlesRes, guidesRes, theoriesRes] = await Promise.all([
    sb.from('articles').select('locale, slug, updated_at').eq('status', 'published'),
    sb.from('guides').select('locale, slug, updated_at').eq('status', 'published'),
    // locale is selected so each theory is listed once, under its own
    // language — see the comment on theoryUrls below.
    sb.from('theories').select('id, locale, updated_at').eq('status', 'published').limit(500),
  ]);

  const articleUrls: MetadataRoute.Sitemap = (articlesRes.data ?? []).map((a: Record<string, string>) => ({
    url: `${SITE_URL}/${a.locale}/${newsPath(a.locale)}/${a.slug}`,
    lastModified: a.updated_at,
    changeFrequency: 'weekly',
    priority: 0.8,
  }));

  const guideUrls: MetadataRoute.Sitemap = (guidesRes.data ?? []).map((g: Record<string, string>) => ({
    url: `${SITE_URL}/${g.locale}/${guidesPath(g.locale)}/${g.slug}`,
    lastModified: g.updated_at,
    changeFrequency: 'monthly',
    priority: 0.7,
  }));

  // One entry per theory, under the locale it was actually written in.
  // Listing every theory under all four locales submitted four URLs serving
  // the same single-language text — textbook duplicate content, and exactly
  // the kind of padding that reads as "scaled content" to a reviewer.
  const theoryUrls: MetadataRoute.Sitemap = (theoriesRes.data ?? []).map((th: Record<string, string>) => {
    const locale = LOCALES.includes(th.locale as (typeof LOCALES)[number]) ? th.locale : 'en';
    return {
      url: `${SITE_URL}/${locale}/${theoriesPath(locale)}/${th.id}`,
      lastModified: th.updated_at,
      changeFrequency: 'weekly' as const,
      priority: 0.75,
    };
  });

  // Profile pages are deliberately absent. They carry a username, an avatar
  // and a counter — nothing a search result should land on, and submitting
  // hundreds of them is a thin-content signal that costs more than the
  // crawl budget it consumes.
  return [
    ...staticEntries,
    ...articleUrls,
    ...guideUrls,
    ...theoryUrls,
  ];
}
