import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/seo';
import type { Locale } from '@/types';

const LOCALES: Locale[] = ['tr', 'es', 'de'];

const NEWS_PATH: Record<string, string> = {
  tr: '/tr/haberler', es: '/es/noticias', de: '/de/nachrichten',
};
const GUIDES_PATH: Record<string, string> = {
  tr: '/tr/rehber', es: '/es/guia', de: '/de/leitfaden',
};

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [];

  // Static pages — always included
  for (const locale of LOCALES) {
    entries.push(
      { url: `${SITE_URL}/${locale}`,              lastModified: new Date(), changeFrequency: 'daily',   priority: 1.0 },
      { url: `${SITE_URL}${NEWS_PATH[locale]}`,    lastModified: new Date(), changeFrequency: 'daily',   priority: 0.9 },
      { url: `${SITE_URL}${GUIDES_PATH[locale]}`,  lastModified: new Date(), changeFrequency: 'weekly',  priority: 0.8 },
      { url: `${SITE_URL}/${locale}/privacy`,      lastModified: new Date(), changeFrequency: 'monthly', priority: 0.3 },
      { url: `${SITE_URL}/${locale}/terms`,        lastModified: new Date(), changeFrequency: 'monthly', priority: 0.3 },
      { url: `${SITE_URL}/${locale}/contact`,      lastModified: new Date(), changeFrequency: 'monthly', priority: 0.3 },
    );
  }

  // Dynamic article pages — only if Supabase is configured
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
    return entries;
  }

  try {
    const { getAllSlugs } = await import('@/lib/content');
    const [newsSlugs, guideSlugs] = await Promise.all([
      getAllSlugs('news'),
      getAllSlugs('guides'),
    ]);

    for (const { locale, slug } of newsSlugs) {
      entries.push({
        url: `${SITE_URL}${NEWS_PATH[locale]}/${slug}`,
        lastModified: new Date(),
        changeFrequency: 'weekly',
        priority: 0.7,
      });
    }

    for (const { locale, slug } of guideSlugs) {
      entries.push({
        url: `${SITE_URL}${GUIDES_PATH[locale]}/${slug}`,
        lastModified: new Date(),
        changeFrequency: 'monthly',
        priority: 0.6,
      });
    }
  } catch {
    // Supabase unreachable during build — return static pages only
  }

  return entries;
}
