import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ replyId: string }> }
) {
  const { replyId } = await params;

  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const sbAdmin = createAdminClient();

  const { data: reply } = await sbAdmin
    .from('forum_replies')
    .select('author_id, thread_id')
    .eq('id', replyId)
    .single();

  if (!reply) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const { data: profile } = await sbAdmin
    .from('profiles')
    .select('is_admin, is_moderator')
    .eq('id', user.id)
    .single();

  const isOwner = reply.author_id === user.id;
  const isMod   = profile?.is_admin || profile?.is_moderator;

  if (!isOwner && !isMod) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  // Hard delete — cascade handles child replies + votes
  const { error } = await sbAdmin.from('forum_replies').delete().eq('id', replyId);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ success: true });
}
