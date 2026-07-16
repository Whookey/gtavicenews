import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

export async function POST(req: Request) {
  const sb = await createClient();
  const { data: { user }, error: authErr } = await sb.auth.getUser();

  if (authErr || !user) {
    return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const pollId = body?.pollId;
  const optionId = body?.optionId;

  if (typeof pollId !== 'string' || typeof optionId !== 'string') {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }

  const sbAdmin = createAdminClient();

  const { data: poll } = await sbAdmin
    .from('polls')
    .select('id, options')
    .eq('id', pollId)
    .eq('is_active', true)
    .maybeSingle();

  if (!poll) return NextResponse.json({ error: 'Poll not found' }, { status: 404 });

  const validOption = (poll.options as Array<{ id: string }>).some(o => o.id === optionId);
  if (!validOption) return NextResponse.json({ error: 'Invalid option' }, { status: 400 });

  const { error: insertErr } = await sbAdmin
    .from('poll_votes')
    .insert({ poll_id: pollId, option_id: optionId, user_id: user.id });

  if (insertErr) {
    if (insertErr.code === '23505') {
      return NextResponse.json({ error: 'You already voted on this poll' }, { status: 409 });
    }
    return NextResponse.json({ error: insertErr.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
