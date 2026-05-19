import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

export async function POST(req: Request) {
  // Verify session server-side (reads from cookies)
  const sb = await createClient();
  const { data: { user }, error: authErr } = await sb.auth.getUser();

  if (authErr || !user) {
    return NextResponse.json({ error: 'Giriş gerekiyor' }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: 'Geçersiz istek' }, { status: 400 });

  const { categoryId, locale, title, bodyHtml, tags } = body as Record<string, unknown>;

  if (!categoryId || typeof categoryId !== 'string') {
    return NextResponse.json({ error: 'Kategori gerekli' }, { status: 400 });
  }
  if (!title || typeof title !== 'string' || !title.trim()) {
    return NextResponse.json({ error: 'Başlık gerekli' }, { status: 400 });
  }
  if (!bodyHtml || typeof bodyHtml !== 'string' || !bodyHtml.trim()) {
    return NextResponse.json({ error: 'İçerik gerekli' }, { status: 400 });
  }

  const sbAdmin = createAdminClient();

  // Verify category exists
  const { data: cat } = await sbAdmin
    .from('forum_categories')
    .select('id, slug')
    .eq('id', categoryId)
    .single();

  if (!cat) {
    return NextResponse.json({ error: 'Kategori bulunamadı' }, { status: 404 });
  }

  // Insert using admin client (bypasses RLS completely)
  const now = new Date().toISOString();
  const { data: thread, error: insertErr } = await sbAdmin
    .from('forum_threads')
    .insert({
      category_id: cat.id,
      author_id: user.id,
      locale: typeof locale === 'string' ? locale : 'en',
      title: title.trim(),
      body_html: bodyHtml,
      tags: Array.isArray(tags) ? tags : [],
      status: 'published',
      is_shadow_banned: false,
      is_pinned: false,
      is_locked: false,
      is_featured: false,
      vote_score: 0,
      reply_count: 0,
      view_count: 0,
      last_reply_at: now,
    })
    .select('id')
    .single();

  if (insertErr || !thread) {
    console.error('[API/forum/threads] Insert error:', insertErr?.message);
    return NextResponse.json(
      { error: insertErr?.message ?? 'Başlık oluşturulamadı' },
      { status: 500 }
    );
  }

  // Increment post_count on user profile (best-effort)
  try { await sbAdmin.rpc('increment_post_count', { user_id: user.id }); } catch { /* ignore */ }

  return NextResponse.json({
    threadId: thread.id,
    categorySlug: cat.slug,
  });
}
