import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

export async function GET() {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();

  const sbAdmin = createAdminClient();
  const { data: poll } = await sbAdmin
    .from('polls')
    .select('id, question_en, question_tr, question_es, question_de, options')
    .eq('is_active', true)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!poll) return NextResponse.json({ poll: null });

  const { data: votes } = await sbAdmin
    .from('poll_votes')
    .select('option_id')
    .eq('poll_id', poll.id);

  const counts: Record<string, number> = {};
  for (const v of votes ?? []) counts[v.option_id] = (counts[v.option_id] ?? 0) + 1;
  const totalVotes = votes?.length ?? 0;

  let userVote: string | null = null;
  if (user) {
    const { data: own } = await sbAdmin
      .from('poll_votes')
      .select('option_id')
      .eq('poll_id', poll.id)
      .eq('user_id', user.id)
      .maybeSingle();
    userVote = own?.option_id ?? null;
  }

  return NextResponse.json({
    poll: {
      id: poll.id,
      question_en: poll.question_en,
      question_tr: poll.question_tr,
      question_es: poll.question_es,
      question_de: poll.question_de,
      options: poll.options,
    },
    counts,
    totalVotes,
    userVote,
    isAuthenticated: Boolean(user),
  });
}
