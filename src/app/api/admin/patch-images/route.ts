import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { findCoverImage } from '@/lib/image-finder';

// Domains that use hotlink protection — images won't load on external sites
const BLOCKED_DOMAINS = [
  'gamespot.com', 'gamerant.com', 'ign.com', 'eurogamer.net',
  'gamesradar.com', 'pcgamesn.com', 'kotaku.com', 'polygon.com',
  'screen_kubrick', 'futurecdn.net', 'static0.',
];

function isBlocked(url: string | null): boolean {
  if (!url) return false;
  return BLOCKED_DOMAINS.some(d => url.includes(d));
}

function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export async function POST(req: Request) {
  const url = new URL(req.url);
  const secret = url.searchParams.get('secret');
  if (!secret || secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const limit = Math.min(parseInt(url.searchParams.get('limit') ?? '20', 10), 100);
  const smart = url.searchParams.get('smart') !== 'false';

  const sb = createAdminClient();

  // Fetch articles that have NULL cover or a hotlink-blocked URL
  const [articlesRes, guidesRes] = await Promise.all([
    sb.from('articles').select('id, title, category, tags, cover_url').limit(limit * 2),
    sb.from('guides').select('id, title, category, tags, cover_url').limit(limit),
  ]);

  type Row = { id: string; title: string; category: string; tags: string[]; cover_url: string | null };

  const articles = (articlesRes.data ?? [] as Row[]).filter(
    a => !a.cover_url || isBlocked(a.cover_url)
  ).slice(0, limit) as Row[];

  const guides = (guidesRes.data ?? [] as Row[]).filter(
    g => !g.cover_url || isBlocked(g.cover_url)
  ).slice(0, limit) as Row[];

  let patched = 0;
  let aiFound = 0;
  const errors: string[] = [];

  async function patchRow(table: 'articles' | 'guides', row: Row) {
    const found = await findCoverImage(
      row.title,
      row.category,
      Array.isArray(row.tags) ? row.tags : [],
    );

    if (found) {
      if (smart && !found.url.includes('unsplash.com')) aiFound++;

      const { error } = await sb
        .from(table)
        .update({ cover_url: found.url, cover_alt: found.alt })
        .eq('id', row.id);

      if (error) errors.push(`${table} ${row.id}: ${error.message}`);
      else patched++;
    }

    await delay(300);
  }

  for (const row of articles) await patchRow('articles', row);
  for (const row of guides)   await patchRow('guides', row);

  return NextResponse.json({
    checked: articles.length + guides.length,
    patched,
    aiFound,
    usedFallback: patched - aiFound,
    skipped: errors.length,
    errors: errors.slice(0, 10),
  });
}
