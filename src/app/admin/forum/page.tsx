import { redirect } from 'next/navigation';
import { createClient } from '@supabase/supabase-js';
import AdminForumPanel from '@/components/admin/AdminForumPanel';

function getSB() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false } }
  );
}

export default async function AdminForumPage() {
  const sb = getSB();

  const [threadsRes, repliesRes, reportsRes, usersRes] = await Promise.all([
    sb.from('forum_threads').select('*, author:profiles!forum_threads_author_id_fkey(username, display_name)')
      .order('created_at', { ascending: false }).limit(50),
    sb.from('forum_replies').select('*, author:profiles!forum_replies_author_id_fkey(username, display_name)')
      .order('created_at', { ascending: false }).limit(50),
    sb.from('reports').select('*').eq('status', 'pending').order('created_at', { ascending: false }),
    sb.from('profiles').select('*').order('joined_at', { ascending: false }).limit(100),
  ]);

  return (
    <AdminForumPanel
      threads={threadsRes.data ?? []}
      replies={repliesRes.data ?? []}
      reports={reportsRes.data ?? []}
      users={usersRes.data ?? []}
    />
  );
}
