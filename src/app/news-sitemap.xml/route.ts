import { createClient } from '@supabase/supabase-js';
import { SITE_URL, PUBLISHER } from '@/config/site';

/**
 * Google News sitemap.
 *
 * A distinct format from the main sitemap and subject to one hard rule: it may
 * only contain articles published in the last 48 hours. Older entries make
 * Google ignore the file, so this is deliberately small and time-bounded —
 * "everything we have" is exactly the wrong content for it (#57).
 *
 * Five minutes of cache: a breaking story that misses this window misses the
 * News surface entirely, so it cannot be stale for long.
 */
export const revalidate = 300;

export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return new Response(emptyFeed(), { headers: xmlHeaders() });

  const sb = createClient(url, key, { auth: { persistSession: false } });
  const cutoff = new Date(Date.now() - 48 * 3600_000).toISOString();

  const { data } = await sb
    .from('articles')
    .select('locale, slug, title, published_at, tags, content_type')
    .eq('status', 'published')
    .eq('noindex', false)
    .is('deleted_at', null)
    .in('content_type', ['news', 'breaking', 'update'])
    .gte('published_at', cutoff)
    .order('published_at', { ascending: false })
    .limit(1000);

  const items = (data ?? []).map(a => {
    const loc = `${SITE_URL}/${a.locale}/news/${a.slug}`;
    return `  <url>
    <loc>${escapeXml(loc)}</loc>
    <news:news>
      <news:publication>
        <news:name>${escapeXml(PUBLISHER.name)}</news:name>
        <news:language>${a.locale}</news:language>
      </news:publication>
      <news:publication_date>${a.published_at}</news:publication_date>
      <news:title>${escapeXml(a.title as string)}</news:title>
    </news:news>
  </url>`;
  }).join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
${items}
</urlset>`;

  return new Response(xml, { headers: xmlHeaders() });
}

function emptyFeed(): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
</urlset>`;
}

function xmlHeaders(): HeadersInit {
  return {
    'content-type': 'application/xml; charset=utf-8',
    'cache-control': 'public, max-age=300, s-maxage=300',
  };
}

/** Five characters, all mandatory: an unescaped & in a headline invalidates
 *  the whole document and Google drops every URL in it. */
function escapeXml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

