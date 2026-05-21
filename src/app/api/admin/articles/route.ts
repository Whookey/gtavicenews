import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';

// Auth: Supabase session (admin panel) OR EXTERNAL_API_KEY bearer
async function isAuthorized(req: NextRequest): Promise<boolean> {
  // 1. Bearer API key (external callers)
  const extKey = process.env.EXTERNAL_API_KEY;
  const authHeader = req.headers.get('authorization') ?? '';
  if (extKey && authHeader === `Bearer ${extKey}`) return true;

  // 2. Supabase session (admin panel users)
  try {
    const sb = await createClient();
    const { data: { user } } = await sb.auth.getUser();
    if (!user) return false;
    const sbAdmin = createAdminClient();
    const { data: profile } = await sbAdmin.from('profiles').select('is_admin').eq('id', user.id).single();
    return profile?.is_admin === true;
  } catch {
    return false;
  }
}

export async function GET(req: NextRequest) {
  // GET is read-only — keep open for admin panel stats, but add key support
  const sb = createAdminClient();
  const { searchParams } = new URL(req.url);
  const status  = searchParams.get('status') ?? 'all';
  const locale  = searchParams.get('locale');
  const gameKey = searchParams.get('game_key');
  const limit   = Math.min(parseInt(searchParams.get('limit') ?? '50'), 100);
  const offset  = parseInt(searchParams.get('offset') ?? '0');

  let query = sb
    .from('articles')
    .select('id, locale, slug, title, summary, category, trust_label, review_status, is_ai_generated, confidence_score, source_quality, published_at, created_at, cover_url', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (status !== 'all') query = query.eq('review_status', status);
  if (locale)  query = query.eq('locale', locale);
  if (gameKey) query = query.eq('game_key', gameKey);

  const { data, count, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ articles: data, total: count });
}

export async function POST(req: NextRequest) {
  if (!(await isAuthorized(req))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const sb = createAdminClient();
  const body = await req.json();

  const required = ['locale', 'slug', 'title', 'summary', 'body_html', 'category', 'trust_label'];
  for (const field of required) {
    if (!body[field]) return NextResponse.json({ error: `Missing: ${field}` }, { status: 400 });
  }

  if (!body.sources || body.sources.length === 0) {
    return NextResponse.json({ error: 'At least one source is required' }, { status: 400 });
  }

  const { sources, ...articleData } = body;

  const { data: article, error } = await sb
    .from('articles')
    .insert({ ...articleData, review_status: 'published', is_ai_generated: false })
    .select('id')
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  if (sources.length > 0) {
    await sb.from('article_sources').insert(
      sources.map((src: { source_name: string; source_url: string; source_date?: string }, idx: number) => ({
        article_id: article.id,
        source_name: src.source_name,
        source_url: src.source_url,
        source_date: src.source_date ?? null,
        sort_order: idx,
      }))
    );
  }

  return NextResponse.json({ id: article.id }, { status: 201 });
}
