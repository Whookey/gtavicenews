import { createClient } from '@supabase/supabase-js';
import type { ForumCategory, ForumThread, ForumReply, UserProfile, Locale } from '@/types';

function getClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false } }
  );
}

export async function getForumCategories(): Promise<ForumCategory[]> {
  const sb = getClient();
  const { data } = await sb
    .from('forum_categories')
    .select('*')
    .eq('is_locked', false)
    .order('sort_order');
  return (data as ForumCategory[]) ?? [];
}

export async function getForumCategory(slug: string): Promise<ForumCategory | null> {
  const sb = getClient();
  const { data } = await sb
    .from('forum_categories')
    .select('*')
    .eq('slug', slug)
    .single();
  return (data as ForumCategory) ?? null;
}

export type ThreadSort = 'hot' | 'new' | 'top';

export async function getThreadsByCategory(
  categoryId: string,
  locale: Locale,
  sort: ThreadSort = 'hot',
  page = 1,
  perPage = 20
): Promise<{ threads: ForumThread[]; total: number }> {
  const sb = getClient();
  const offset = (page - 1) * perPage;

  let query = sb
    .from('forum_threads')
    .select('*, author:profiles!forum_threads_author_id_fkey(*)', { count: 'exact' })
    .eq('category_id', categoryId)
    .eq('locale', locale)
    .eq('status', 'published')
    .eq('is_shadow_banned', false);

  if (sort === 'new') {
    query = query.order('created_at', { ascending: false });
  } else if (sort === 'top') {
    query = query.order('vote_score', { ascending: false });
  } else {
    // Hot: weighted by votes + recency
    query = query.order('is_pinned', { ascending: false })
      .order('last_reply_at', { ascending: false });
  }

  const { data, count } = await query.range(offset, offset + perPage - 1);
  return { threads: (data as ForumThread[]) ?? [], total: count ?? 0 };
}

export async function getRecentThreads(locale: Locale, limit = 10): Promise<ForumThread[]> {
  const sb = getClient();
  const { data } = await sb
    .from('forum_threads')
    .select('*, author:profiles!forum_threads_author_id_fkey(*), category:forum_categories(*)')
    .eq('locale', locale)
    .eq('status', 'published')
    .eq('is_shadow_banned', false)
    .order('created_at', { ascending: false })
    .limit(limit);
  return (data as ForumThread[]) ?? [];
}

export async function getAllThreads(
  locale: Locale,
  sort: ThreadSort = 'hot',
  limit = 30
): Promise<{ threads: ForumThread[]; total: number }> {
  const sb = getClient();

  let query = sb
    .from('forum_threads')
    .select('*, author:profiles!forum_threads_author_id_fkey(*), category:forum_categories(*)', { count: 'exact' })
    .eq('locale', locale)
    .eq('status', 'published')
    .eq('is_shadow_banned', false);

  if (sort === 'new') {
    query = query.order('created_at', { ascending: false });
  } else if (sort === 'top') {
    query = query.order('vote_score', { ascending: false });
  } else {
    query = query
      .order('is_pinned', { ascending: false })
      .order('last_reply_at', { ascending: false });
  }

  const { data, count } = await query.limit(limit);
  return { threads: (data as ForumThread[]) ?? [], total: count ?? 0 };
}

export async function getHotThreads(locale: Locale, limit = 5): Promise<ForumThread[]> {
  const sb = getClient();
  const { data } = await sb
    .from('forum_threads')
    .select('*, author:profiles!forum_threads_author_id_fkey(*), category:forum_categories(*)')
    .eq('locale', locale)
    .eq('status', 'published')
    .eq('is_shadow_banned', false)
    .order('vote_score', { ascending: false })
    .order('reply_count', { ascending: false })
    .limit(limit);
  return (data as ForumThread[]) ?? [];
}

export async function getThread(threadId: string, userId?: string): Promise<ForumThread | null> {
  const sb = getClient();
  const { data, error } = await sb
    .from('forum_threads')
    .select('*, author:profiles!forum_threads_author_id_fkey(*), category:forum_categories(*)')
    .eq('id', threadId)
    .eq('status', 'published')
    .maybeSingle();

  if (error) console.error('[getThread] error:', error.message);
  if (!data) return null;
  const thread = data as ForumThread;

  if (userId) {
    const { data: vote } = await sb
      .from('thread_votes')
      .select('value')
      .eq('thread_id', threadId)
      .eq('user_id', userId)
      .single();
    thread.user_vote = (vote as { value: number } | null)?.value ?? null;
  }

  return thread;
}

export interface ArticleDiscussion {
  threadId: string;
  title: string;
  categorySlug: string;
  replyCount: number;
}

/**
 * The forum thread opened for an article, if there is one.
 *
 * The content pipeline already opens a thread per published article and writes
 * `source_article_id` on it, but nothing ever linked back: a reader finished
 * the piece with no door into the rest of the site. Sending one visitor to a
 * second page is two impressions instead of one, and it is a far easier lever
 * than chasing a higher RPM on the first.
 *
 * Failure is silent on purpose. This is a band under an article; if the forum
 * table is unreachable the article still has to render.
 */
export async function getThreadForArticle(articleId: string): Promise<ArticleDiscussion | null> {
  if (!articleId) return null;
  const sb = getClient();
  const { data } = await sb
    .from('forum_threads')
    .select('id, title, reply_count, category:forum_categories(slug)')
    .eq('source_article_id', articleId)
    .eq('status', 'published')
    .maybeSingle();

  if (!data) return null;
  const row = data as unknown as {
    id: string;
    title: string;
    reply_count: number | null;
    category: { slug: string } | { slug: string }[] | null;
  };
  const category = Array.isArray(row.category) ? row.category[0] : row.category;
  if (!category?.slug) return null;

  return {
    threadId: row.id,
    title: row.title,
    categorySlug: category.slug,
    replyCount: row.reply_count ?? 0,
  };
}

/**
 * Increments a thread's view count. Call this once, from the page component
 * only (not generateMetadata, which also fetches the thread) — calling it in
 * both would double-count every real visit.
 */
export function incrementThreadViews(threadId: string): void {
  const sb = getClient();
  sb.rpc('increment_thread_views', { thread_id: threadId }).then(undefined, () => {});
}

export async function getThreadReplies(
  threadId: string,
  userId?: string
): Promise<ForumReply[]> {
  const sb = getClient();
  const { data } = await sb
    .from('forum_replies')
    .select('*, author:profiles!forum_replies_author_id_fkey(*)')
    .eq('thread_id', threadId)
    .eq('is_shadow_banned', false)
    .is('parent_id', null)
    .order('created_at');

  if (!data) return [];
  const replies = data as ForumReply[];

  // Fetch nested replies
  const { data: childData } = await sb
    .from('forum_replies')
    .select('*, author:profiles!forum_replies_author_id_fkey(*)')
    .eq('thread_id', threadId)
    .eq('is_shadow_banned', false)
    .not('parent_id', 'is', null)
    .order('created_at');

  const children = (childData as ForumReply[]) ?? [];

  // Fetch user votes
  if (userId && replies.length > 0) {
    const allIds = [...replies.map(r => r.id), ...children.map(r => r.id)];
    const { data: votes } = await sb
      .from('reply_votes')
      .select('reply_id, value')
      .eq('user_id', userId)
      .in('reply_id', allIds);

    const voteMap = new Map<string, number>();
    (votes as Array<{ reply_id: string; value: number }> ?? []).forEach(v => {
      voteMap.set(v.reply_id, v.value);
    });

    replies.forEach(r => { r.user_vote = voteMap.get(r.id) ?? null; });
    children.forEach(r => { r.user_vote = voteMap.get(r.id) ?? null; });
  }

  // Attach children to parents
  const childrenByParent = new Map<string, ForumReply[]>();
  children.forEach(child => {
    const pid = child.parent_id!;
    if (!childrenByParent.has(pid)) childrenByParent.set(pid, []);
    childrenByParent.get(pid)!.push(child);
  });

  replies.forEach(r => {
    r.children = childrenByParent.get(r.id) ?? [];
  });

  return replies;
}
