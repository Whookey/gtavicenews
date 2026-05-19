import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

export async function POST(req: Request) {
  const sb = await createClient();
  const { data: { user }, error: authErr } = await sb.auth.getUser();

  if (authErr || !user) {
    return NextResponse.json({ error: 'Giriş gerekiyor' }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: 'Geçersiz istek' }, { status: 400 });

  const { locale, title, summary, bodyHtml, coverUrl, tags } = body as Record<string, unknown>;

  if (!title || typeof title !== 'string' || !title.trim()) {
    return NextResponse.json({ error: 'Başlık gerekli' }, { status: 400 });
  }
  if (!summary || typeof summary !== 'string' || !summary.trim()) {
    return NextResponse.json({ error: 'Özet gerekli' }, { status: 400 });
  }
  if (!bodyHtml || typeof bodyHtml !== 'string' || !bodyHtml.trim()) {
    return NextResponse.json({ error: 'İçerik gerekli' }, { status: 400 });
  }

  const sbAdmin = createAdminClient();

  const { data: theory, error: insertErr } = await sbAdmin
    .from('theories')
    .insert({
      author_id: user.id,
      locale: typeof locale === 'string' ? locale : 'en',
      title: title.trim(),
      summary: summary.trim(),
      body_html: bodyHtml,
      cover_url: typeof coverUrl === 'string' && coverUrl.trim() ? coverUrl.trim() : null,
      tags: Array.isArray(tags) ? tags : [],
      status: 'published',
      is_featured: false,
      is_verified: false,
      credibility_score: 50,
      vote_likely: 0,
      vote_possible: 0,
      vote_fake: 0,
      view_count: 0,
    })
    .select('id')
    .single();

  if (insertErr || !theory) {
    console.error('[API/theories] Insert error:', insertErr?.message);
    return NextResponse.json(
      { error: insertErr?.message ?? 'Teori oluşturulamadı' },
      { status: 500 }
    );
  }

  // Increment theory_count on user profile (best-effort)
  try { await sbAdmin.rpc('increment_theory_count', { user_id: user.id }); } catch { /* ignore */ }

  return NextResponse.json({ theoryId: theory.id });
}
