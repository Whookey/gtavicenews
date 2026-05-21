import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';

export async function GET(req: NextRequest) {
  const sb = createAdminClient();
  const { searchParams } = new URL(req.url);
  const game = searchParams.get('game');
  const limit  = Math.min(parseInt(searchParams.get('limit')  ?? '50'), 100);
  const offset = parseInt(searchParams.get('offset') ?? '0');

  let query = sb
    .from('guides')
    .select('id, locale, slug, title, summary, category, game_tag, difficulty, status, published_at, created_at, cover_url, game_key', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (game) query = query.eq('game_tag', game);

  const { data, count, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ guides: data, total: count });
}

export async function POST(req: NextRequest) {
  const sb = createAdminClient();
  const body = await req.json();

  const required = ['locale', 'slug', 'title', 'summary', 'body_html', 'category'];
  for (const field of required) {
    if (!body[field]) return NextResponse.json({ error: `Eksik alan: ${field}` }, { status: 400 });
  }

  const { data: guide, error } = await sb
    .from('guides')
    .insert({
      locale:     body.locale,
      slug:       body.slug,
      title:      body.title,
      summary:    body.summary,
      body_html:  body.body_html,
      category:   body.category,
      game_tag:   body.game_tag ?? 'gta_vi',
      difficulty: body.difficulty ?? 'beginner',
      cover_url:  body.cover_url ?? null,
      cover_alt:  body.cover_alt ?? null,
      game_key:   body.game_key ?? 'gta6',
      status:     body.status ?? 'published',
      published_at: body.status === 'published' ? new Date().toISOString() : null,
    })
    .select('id')
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ id: guide.id }, { status: 201 });
}
