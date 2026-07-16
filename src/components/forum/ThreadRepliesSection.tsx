'use client';

import { useState, useCallback, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { ForumReply, Locale } from '@/types';
import ReplyCard from './ReplyCard';
import ReplyEditor from './ReplyEditor';

interface Props {
  threadId: string;
  locale: Locale;
  isLocked: boolean;
  initialReplies: ForumReply[];
  categorySlug: string;
  threadSlug: string;
}

export default function ThreadRepliesSection({
  threadId,
  locale,
  isLocked,
  initialReplies,
  categorySlug,
  threadSlug,
}: Props) {
  const [replies, setReplies] = useState<ForumReply[]>(initialReplies);
  const [replyCount, setReplyCount] = useState(initialReplies.length);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  const fp = locale === 'es' ? 'foro' : 'forum';

  // Fetch current user once on mount
  useEffect(() => {
    createClient().auth.getUser().then(({ data: { user } }) => {
      setCurrentUserId(user?.id ?? null);
    });
  }, []);

  const refreshReplies = useCallback(async () => {
    const sb = createClient();
    const { data: flat } = await sb
      .from('forum_replies')
      .select('*, author:profiles!forum_replies_author_id_fkey(*)')
      .eq('thread_id', threadId)
      .eq('is_shadow_banned', false)
      .order('created_at');

    if (!flat) return;

    const topLevel = (flat as ForumReply[]).filter(r => !r.parent_id);
    const children = (flat as ForumReply[]).filter(r => !!r.parent_id);

    const childMap = new Map<string, ForumReply[]>();
    children.forEach(c => {
      const pid = c.parent_id!;
      if (!childMap.has(pid)) childMap.set(pid, []);
      childMap.get(pid)!.push(c);
    });

    topLevel.forEach(r => { r.children = childMap.get(r.id) ?? []; });

    setReplies(topLevel);
    setReplyCount(flat.length);
  }, [threadId]);

  function L(tr: string, es: string, de: string, en: string) {
    return locale === 'tr' ? tr : locale === 'es' ? es : locale === 'de' ? de : en;
  }

  const replyLabel     = `${L('Yanıtlar','Respuestas','Antworten','Replies')} (${replyCount})`;
  const postReplyLabel = L('Yanıt Yaz','Publicar Respuesta','Antwort schreiben','Post a Reply');
  const noRepliesLabel = L('Henüz yanıt yok. İlk yanıtı sen yaz!','Sin respuestas aún. ¡Sé el primero!','Noch keine Antworten. Sei der Erste!','No replies yet. Be the first to respond!');

  return (
    <section aria-label="Replies">
      <h2 className="font-display text-2xl tracking-widest text-neon-cyan mb-5 uppercase">
        {replyLabel}
      </h2>

      {replies.length > 0 ? (
        <div className="space-y-4 mb-8">
          {replies.map(reply => (
            <ReplyCard
              key={reply.id}
              reply={reply}
              locale={locale}
              threadId={threadId}
              currentUserId={currentUserId}
              isLocked={isLocked}
              onReplyAdded={refreshReplies}
              onDeleted={refreshReplies}
            />
          ))}
        </div>
      ) : (
        <div className="glass rounded-xl p-8 border border-white/8 text-center mb-8">
          <p className="text-2xl mb-2">💬</p>
          <p className="text-ink-muted text-sm">{noRepliesLabel}</p>
        </div>
      )}

      {/* Reply form */}
      <div className="glass rounded-xl border border-white/10 p-5">
        <h3 className="font-display text-lg tracking-wide text-neon-yellow mb-4">{postReplyLabel}</h3>
        <ReplyEditor
          threadId={threadId}
          locale={locale}
          isLocked={isLocked}
          onSuccess={refreshReplies}
        />
      </div>
    </section>
  );
}
