import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';

// Per-category fallback images — same set as pipeline/publisher.ts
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

export async function POST(req: Request) {
  // Simple secret check — must pass ?secret=CRON_SECRET
  const url = new URL(req.url);
  const secret = url.searchParams.get('secret');
  if (!secret || secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const sb = createAdminClient();

  // Fetch all articles and guides with null cover_url
  const [articlesRes, guidesRes] = await Promise.all([
    sb.from('articles').select('id, category').is('cover_url', null),
    sb.from('guides').select('id, category').is('cover_url', null),
  ]);

  const articles = articlesRes.data ?? [];
  const guides   = guidesRes.data ?? [];

  let patched = 0;
  const errors: string[] = [];

  // Patch articles
  for (const row of articles) {
    const { error } = await sb
      .from('articles')
      .update({ cover_url: getFallback(row.category), cover_alt: `GTA VI ${row.category}` })
      .eq('id', row.id);
    if (error) errors.push(`article ${row.id}: ${error.message}`);
    else patched++;
  }

  // Patch guides
  for (const row of guides) {
    const { error } = await sb
      .from('guides')
      .update({ cover_url: getFallback(row.category), cover_alt: `GTA VI ${row.category}` })
      .eq('id', row.id);
    if (error) errors.push(`guide ${row.id}: ${error.message}`);
    else patched++;
  }

  return NextResponse.json({
    patched,
    skipped: errors.length,
    errors: errors.slice(0, 10),
  });
}
