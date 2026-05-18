import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';

interface Params { params: Promise<{ id: string }> }

export async function GET(_req: NextRequest, { params }: Params) {
  const { id } = await params;
  const sb = createAdminClient();

  const { data, error } = await sb
    .from('articles')
    .select('*, article_sources(id, source_name, source_url, source_date, sort_order)')
    .eq('id', id)
    .single();

  if (error || !data) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json(data);
}

export async function PUT(req: NextRequest, { params }: Params) {
  const { id } = await params;
  const sb = createAdminClient();
  const body = await req.json();
  const { sources, ...articleData } = body;

  const { error } = await sb
    .from('articles')
    .update({ ...articleData, updated_at: new Date().toISOString() })
    .eq('id', id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // Replace sources if provided
  if (sources !== undefined) {
    await sb.from('article_sources').delete().eq('article_id', id);
    if (sources.length > 0) {
      await sb.from('article_sources').insert(
        sources.map((s: { source_name: string; source_url: string; source_date?: string }, i: number) => ({
          article_id: id,
          source_name: s.source_name,
          source_url: s.source_url,
          source_date: s.source_date ?? null,
          sort_order: i,
        }))
      );
    }
  }

  return NextResponse.json({ ok: true });
}

export async function PATCH(req: NextRequest, { params }: Params) {
  const { id } = await params;
  const sb = createAdminClient();
  const { action } = await req.json();

  if (action === 'approve') {
    await sb.from('articles').update({
      review_status: 'published',
      status: 'published',
      published_at: new Date().toISOString(),
    }).eq('id', id);
    return NextResponse.json({ ok: true });
  }

  if (action === 'reject') {
    await sb.from('articles').update({ review_status: 'rejected', status: 'archived' }).eq('id', id);
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const { id } = await params;
  const sb = createAdminClient();
  await sb.from('article_sources').delete().eq('article_id', id);
  const { error } = await sb.from('articles').delete().eq('id', id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
