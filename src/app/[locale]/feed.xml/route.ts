import { createClient } from '@supabase/supabase-js';
import { routing } from '@/i18n/routing';
import { SITE_URL, SITE_NAME } from '@/lib/seo';
import { newsPath } from '@/lib/paths';
import type { Locale } from '@/types';

export const revalidate = 900; // 15 min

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

function stripHtml(html: string): string {
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

interface FeedRow {
  slug: string;
  title: string;
  summary: string;
  body_html?: string;
  cover_url?: string;
  published_at?: string;
  created_at: string;
  author_name?: string;
}

export async function GET(_req: Request, { params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!routing.locales.includes(locale as Locale)) {
    return new Response('Not found', { status: 404 });
  }

  const sb = getSB();
  const base = `${SITE_URL}/${locale}`;
  const newsBase = newsPath(locale as Locale);

  let rows: FeedRow[] = [];
  if (sb) {
    const { data } = await sb
      .from('articles')
      .select('slug, title, summary, body_html, cover_url, published_at, created_at, author_name')
      .eq('locale', locale)
      .eq('status', 'published')
      .order('published_at', { ascending: false })
      .limit(50);
    rows = (data ?? []) as FeedRow[];
  }

  const items = rows.map(a => {
    const url = `${base}/${newsBase}/${a.slug}`;
    const pubDate = new Date(a.published_at ?? a.created_at).toUTCString();
    const description = escapeXml(stripHtml(a.summary || a.body_html || '').slice(0, 400));
    return `  <item>
    <title>${escapeXml(a.title)}</title>
    <link>${url}</link>
    <guid isPermaLink="true">${url}</guid>
    <pubDate>${pubDate}</pubDate>
    <description>${description}</description>
    ${a.cover_url ? `<enclosure url="${escapeXml(a.cover_url)}" type="image/jpeg" />` : ''}
    ${a.author_name ? `<dc:creator>${escapeXml(a.author_name)}</dc:creator>` : ''}
  </item>`;
  }).join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">
<channel>
  <title>${escapeXml(SITE_NAME)} — ${locale.toUpperCase()}</title>
  <link>${base}</link>
  <atom:link href="${base}/feed.xml" rel="self" type="application/rss+xml" />
  <description>Latest GTA VI news, leaks, and analysis</description>
  <language>${locale}</language>
  <ttl>15</ttl>
${items}
</channel>
</rss>`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=900, stale-while-revalidate=1800',
    },
  });
}
