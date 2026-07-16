import { createClient } from '@supabase/supabase-js';
import { SITE_URL, SITE_NAME } from '@/lib/seo';
import { newsPath } from '@/lib/paths';
import type { Locale } from '@/types';

// Google News sitemap — only articles published in the last 48h, per spec.
// https://developers.google.com/search/docs/crawling-indexing/sitemaps/news-sitemap
export const revalidate = 600; // 10 min

function getSB() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

function escapeXml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

const NEWS_LANG: Record<string, string> = { en: 'en', tr: 'tr', es: 'es', de: 'de' };

interface Row {
  locale: string;
  slug: string;
  title: string;
  published_at?: string;
  created_at: string;
}

export async function GET() {
  const sb = getSB();
  const twoDaysAgo = new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString();

  let rows: Row[] = [];
  if (sb) {
    const { data } = await sb
      .from('articles')
      .select('locale, slug, title, published_at, created_at')
      .eq('status', 'published')
      .gte('published_at', twoDaysAgo)
      .order('published_at', { ascending: false })
      .limit(1000);
    rows = (data ?? []) as Row[];
  }

  const urls = rows.map(a => {
    const path = newsPath(a.locale as Locale);
    const loc = `${SITE_URL}/${a.locale}/${path}/${a.slug}`;
    const pubDate = new Date(a.published_at ?? a.created_at).toISOString();
    const lang = NEWS_LANG[a.locale] ?? 'en';
    return `  <url>
    <loc>${loc}</loc>
    <news:news>
      <news:publication>
        <news:name>${escapeXml(SITE_NAME)}</news:name>
        <news:language>${lang}</news:language>
      </news:publication>
      <news:publication_date>${pubDate}</news:publication_date>
      <news:title>${escapeXml(a.title)}</news:title>
    </news:news>
  </url>`;
  }).join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
${urls}
</urlset>`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=600, stale-while-revalidate=1200',
    },
  });
}
