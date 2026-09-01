import { SITE_URL, SITE_NAME, SITE_TAGLINE } from '@/config/site';
import { isLocale, getLocale } from '@/config/locales';
import { getLatestArticles } from '@/lib/db/queries';

/** Per-locale RSS. Still a real referral source for a news site, and free. */
export const revalidate = 600;

export async function GET(_req: Request, { params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) return new Response('Not found', { status: 404 });

  const articles = await getLatestArticles(locale, 30);
  const self = `${SITE_URL}/${locale}/feed.xml`;
  const built = new Date().toUTCString();

  const items = articles.map(a => {
    const link = `${SITE_URL}/${locale}/news/${a.slug}`;
    const date = a.published_at ? new Date(a.published_at).toUTCString() : built;
    return `    <item>
      <title>${escapeXml(a.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <pubDate>${date}</pubDate>
      <description>${escapeXml(a.standfirst ?? a.summary)}</description>
${a.cover_url ? `      <enclosure url="${escapeXml(a.cover_url)}" type="image/jpeg" />\n` : ''}    </item>`;
  }).join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(SITE_NAME)}</title>
    <link>${SITE_URL}/${locale}</link>
    <description>${escapeXml(SITE_TAGLINE)}</description>
    <language>${getLocale(locale).hreflang}</language>
    <lastBuildDate>${built}</lastBuildDate>
    <atom:link href="${escapeXml(self)}" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: {
      'content-type': 'application/rss+xml; charset=utf-8',
      'cache-control': 'public, max-age=600, s-maxage=600',
    },
  });
}

function escapeXml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}
