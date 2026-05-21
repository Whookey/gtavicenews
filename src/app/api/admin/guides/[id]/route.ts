import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const sb = createAdminClient();
  const { data, error } = await sb.from('guides').select('*').eq('id', id).single();
  if (error || !data) return NextResponse.json({ error: 'Rehber bulunamadı' }, { status: 404 });
  return NextResponse.json(data);
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const sb = createAdminClient();
  const body = await req.json();

  const { error } = await sb.from('guides').update({
    locale:     body.locale,
    slug:       body.slug,
    title:      body.title,
    summary:    body.summary,
    body_html:  body.body_html,
    category:   body.category,
    game_tag:   body.game_tag,
    difficulty: body.difficulty,
    cover_url:  body.cover_url || null,
    cover_alt:  body.cover_alt || null,
    game_key:   body.game_key,
    status:     body.status,
    published_at: body.status === 'published' ? new Date().toISOString() : null,
  }).eq('id', id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const sb = createAdminClient();
  const { error } = await sb.from('guides').delete().eq('id', id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
