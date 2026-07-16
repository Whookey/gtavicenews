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

  const staticEntries: MetadataRoute.Sitemap = LOCALES.flatMap(locale => [
    { url: `${SITE_URL}/${locale}`, lastModified: now, changeFrequency: 'daily', priority: 1.0 },
    { url: `${SITE_URL}/${locale}/${newsPath(locale)}`, lastModified: now, changeFrequency: 'hourly', priority: 0.9 },
    { url: `${SITE_URL}/${locale}/${guidesPath(locale)}`, lastModified: now, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${SITE_URL}/${locale}/${forumPath(locale)}`, lastModified: now, changeFrequency: 'hourly', priority: 0.9 },
    { url: `${SITE_URL}/${locale}/${theoriesPath(locale)}`, lastModified: now, changeFrequency: 'daily', priority: 0.85 },
    { url: `${SITE_URL}/${locale}/release-date`, lastModified: now, changeFrequency: 'daily', priority: 0.95 },
    { url: `${SITE_URL}/${locale}/characters`, lastModified: now, changeFrequency: 'weekly', priority: 0.85 },
    { url: `${SITE_URL}/${locale}/map`, lastModified: now, changeFrequency: 'weekly', priority: 0.85 },
    { url: `${SITE_URL}/${locale}/faq`, lastModified: now, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${SITE_URL}/${locale}/leaderboard`, lastModified: now, changeFrequency: 'daily', priority: 0.6 },
    { url: `${SITE_URL}/${locale}/privacy`, lastModified: now, changeFrequency: 'yearly', priority: 0.2 },
    { url: `${SITE_URL}/${locale}/terms`, lastModified: now, changeFrequency: 'yearly', priority: 0.2 },
  ]);

  if (!sb) return staticEntries;

  const [articlesRes, guidesRes, theoriesRes, profilesRes] = await Promise.all([
    sb.from('articles').select('locale, slug, updated_at').eq('status', 'published'),
    sb.from('guides').select('locale, slug, updated_at').eq('status', 'published'),
    sb.from('theories').select('id, updated_at').eq('status', 'published').limit(500),
    sb.from('profiles').select('username, last_active_at').limit(500),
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

  const theoryUrls: MetadataRoute.Sitemap = (theoriesRes.data ?? []).flatMap((th: Record<string, string>) =>
    LOCALES.map(locale => ({
      url: `${SITE_URL}/${locale}/${theoriesPath(locale)}/${th.id}`,
      lastModified: th.updated_at,
      changeFrequency: 'weekly' as const,
      priority: 0.75,
    }))
  );

  const profileUrls: MetadataRoute.Sitemap = (profilesRes.data ?? []).map((p: Record<string, string>) => ({
    url: `${SITE_URL}/en/profile/${p.username}`,
    lastModified: p.last_active_at,
    changeFrequency: 'weekly',
    priority: 0.4,
  }));

  return [
    ...staticEntries,
    ...articleUrls,
    ...guideUrls,
    ...theoryUrls,
    ...profileUrls,
  ];
}
