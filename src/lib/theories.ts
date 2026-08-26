import { createClient } from '@supabase/supabase-js';
import type { Theory, TheoryVerdict, Locale } from '@/types';

function getClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false } }
  );
}

export type TheorySort = 'hot' | 'new' | 'top';

export async function getTheories(
  locale: Locale,
  sort: TheorySort = 'hot',
  page = 1,
  perPage = 20
): Promise<{ theories: Theory[]; total: number }> {
  const sb = getClient();
  const offset = (page - 1) * perPage;

  let query = sb
    .from('theories')
    .select('*, author:profiles!theories_author_id_fkey(*)', { count: 'exact' })
    .eq('locale', locale)
    .eq('status', 'published');

  if (sort === 'new') {
    query = query.order('created_at', { ascending: false });
  } else if (sort === 'top') {
    query = query.order('credibility_score', { ascending: false });
  } else {
    query = query
      .order('is_featured', { ascending: false })
      .order('credibility_score', { ascending: false })
      .order('created_at', { ascending: false });
  }

  const { data, count } = await query.range(offset, offset + perPage - 1);
  return { theories: (data as Theory[]) ?? [], total: count ?? 0 };
}

export async function getFeaturedTheories(locale: Locale, limit = 3): Promise<Theory[]> {
  const sb = getClient();
  const { data } = await sb
    .from('theories')
    .select('*, author:profiles!theories_author_id_fkey(*)')
    .eq('locale', locale)
    .eq('status', 'published')
    .eq('is_featured', true)
    .order('credibility_score', { ascending: false })
    .limit(limit);
  return (data as Theory[]) ?? [];
}

export async function getTheory(id: string, userId?: string): Promise<Theory | null> {
  const sb = getClient();
  const { data, error } = await sb
    .from('theories')
    .select('*, author:profiles!theories_author_id_fkey(*)')
    .eq('id', id)
    .eq('status', 'published')
    .maybeSingle();

  if (error) console.error('[getTheory] error:', error.message);
  if (!data) return null;
  const theory = data as Theory;

  if (userId) {
    const { data: vote } = await sb
      .from('theory_votes')
      .select('verdict')
      .eq('theory_id', id)
      .eq('user_id', userId)
      .maybeSingle();
    theory.user_verdict = (vote as { verdict: TheoryVerdict } | null)?.verdict ?? null;
  }

  return theory;
}

/** Increments a theory's view count. Call once per real visit, from the page component. */
export function incrementTheoryViews(id: string): void {
  const sb = getClient();
  sb.rpc('increment_theory_views', { theory_id: id }).then(undefined, () => {});
}

export async function getTopTheorists(limit = 5) {
  const sb = getClient();
  const { data } = await sb
    .from('profiles')
    .select('*')
    .order('theory_count', { ascending: false })
    .limit(limit);
  return data ?? [];
}
