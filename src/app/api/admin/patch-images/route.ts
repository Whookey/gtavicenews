import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { findCoverImage } from '@/lib/image-finder';

const FALLBACK_IMAGES: Record<string, string> = {
  news:       'https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=1200&q=80',
  leaks:      'https://images.unsplash.com/photo-1514236203432-44fe5abb85f9?auto=format&fit=crop&w=1200&q=80',
  gameplay:   'https://images.unsplash.com/photo-1511512578047-dfb367046420?auto=format&fit=crop&w=1200&q=80',
  characters: 'https://images.unsplash.com/photo-1604872441539-ef1db9b25f92?auto=format&fit=crop&w=1200&q=80',
  map:        'https://images.unsplash.com/photo-1480714378408-67cf0d13bc1b?auto=format&fit=crop&w=1200&q=80',
  release:    'https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&w=1200&q=80',
  other:      'https://images.unsplash.com/photo-1538648795929-05ed87dc9f4e?auto=format&fit=crop&w=1200&q=80',
};

function getFallback(category: string): string {
  return FALLBACK_IMAGES[category?.toLowerCase()] ?? FALLBACK_IMAGES.other;
}

// Delay helper to avoid hammering the OpenAI API
function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export async function POST(req: Request) {
  const url = new URL(req.url);
  const secret = url.searchParams.get('secret');
  if (!secret || secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // ?limit=N caps how many articles are patched per run (default 10 to control AI costs)
  const limit = Math.min(parseInt(url.searchParams.get('limit') ?? '10', 10), 50);
  // ?smart=false disables AI search and uses static fallbacks only
  const smart = url.searchParams.get('smart') !== 'false';

  const sb = createAdminClient();

  const [articlesRes, guidesRes] = await Promise.all([
    sb.from('articles').select('id, title, category, tags').is('cover_url', null).limit(limit),
    sb.from('guides').select('id, title, category, tags').is('cover_url', null).limit(limit),
  ]);

  const articles = articlesRes.data ?? [];
  const guides   = guidesRes.data ?? [];

  let patched = 0;
  let aiFound = 0;
  const errors: string[] = [];

  async function patchRow(table: 'articles' | 'guides', row: { id: string; title: string; category: string; tags: string[] }) {
    let coverUrl = getFallback(row.category);
    let coverAlt = `GTA VI ${row.category}`;

    if (smart) {
      const found = await findCoverImage(row.title, row.category, row.tags ?? []);
      if (found) {
        coverUrl = found.url;
        coverAlt = found.alt;
        aiFound++;
      }
      // Small delay between AI calls to avoid rate limits
      await delay(500);
    }

    const { error } = await sb
      .from(table)
      .update({ cover_url: coverUrl, cover_alt: coverAlt })
      .eq('id', row.id);

    if (error) errors.push(`${table} ${row.id}: ${error.message}`);
    else patched++;
  }

  // Process sequentially to respect OpenAI rate limits
  for (const row of articles) {
    await patchRow('articles', row as { id: string; title: string; category: string; tags: string[] });
  }
  for (const row of guides) {
    await patchRow('guides', row as { id: string; title: string; category: string; tags: string[] });
  }

  return NextResponse.json({
    patched,
    aiFound,
    staticFallback: patched - aiFound,
    skipped: errors.length,
    errors: errors.slice(0, 10),
  });
}
