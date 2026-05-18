'use client';

import { useState } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { cn } from '@/lib/utils';
import type { ForumReply, Locale } from '@/types';
import { getRankName } from '@/types';
import VoteButtons from './VoteButtons';
import ReplyEditor from './ReplyEditor';

interface ReplyCardProps {
  reply: ForumReply;
  locale: Locale;
  threadId: string;
  isLocked?: boolean;
  depth?: number;
  onReplyAdded?: () => void;
}

export default function ReplyCard({ reply, locale, threadId, isLocked, depth = 0, onReplyAdded }: ReplyCardProps) {
  const [showReplyEditor, setShowReplyEditor] = useState(false);
  const author = reply.author;

  return (
    <div className={cn(depth > 0 && 'ml-4 sm:ml-6 pl-3 sm:pl-4 border-l border-white/8')}>
      <div className="glass rounded-xl border border-white/6 p-3 sm:p-4 hover:border-white/12 transition-colors">
        {/* Author */}
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="flex items-center gap-2 min-w-0">
            {author ? (
              <a href={`/${locale}/profile/${author.username}`} className="flex items-center gap-2 group/author min-w-0">
                {author.avatar_url ? (
                  <img
                    src={author.avatar_url}
                    alt=""
                    className="w-7 h-7 rounded-full object-cover ring-1 ring-white/10 group-hover/author:ring-neon-cyan/40 transition-all shrink-0"
                  />
                ) : (
                  <span className="w-7 h-7 rounded-full bg-neon-gradient flex items-center justify-center text-[0.6rem] font-bold text-bg ring-1 ring-neon-cyan/20 shrink-0">
                    {(author.display_name ?? author.username)[0].toUpperCase()}
                  </span>
                )}
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-sm font-medium text-ink group-hover/author:text-neon-yellow transition-colors truncate max-w-[120px] sm:max-w-none">
                      {author.display_name ?? author.username}
                    </span>
                    {author.is_moderator && (
                      <span className="text-[0.5rem] px-1 py-0.5 rounded bg-neon-cyan/15 text-neon-cyan font-mono border border-neon-cyan/20 shrink-0">MOD</span>
                    )}
                    {author.is_admin && (
                      <span className="text-[0.5rem] px-1 py-0.5 rounded bg-neon-yellow/15 text-neon-yellow font-mono border border-neon-yellow/20 shrink-0">ADMIN</span>
                    )}
                  </div>
                  <div className="text-[0.6rem] text-neon-pink hidden sm:block">{getRankName(author.level)}</div>
                </div>
              </a>
            ) : (
              <span className="text-sm text-ink-muted italic">[deleted]</span>
            )}
          </div>
          <time dateTime={reply.created_at} className="text-[0.65rem] text-ink-muted shrink-0">
            {formatDistanceToNow(new Date(reply.created_at), { addSuffix: true })}
          </time>
        </div>

        {/* Body */}
        <div
          className="article-prose text-sm mb-3 overflow-hidden"
          dangerouslySetInnerHTML={{ __html: reply.body_html }}
        />

        {/* Actions */}
        <div className="flex items-center gap-3 pt-2 border-t border-white/5">
          <VoteButtons
            targetId={reply.id}
            targetType="reply"
            initialScore={reply.vote_score}
            userVote={reply.user_vote ?? null}
            isLocked={isLocked}
            locale={locale}
            compact
          />
          {!isLocked && depth < 2 && (
            <button
              onClick={() => setShowReplyEditor(v => !v)}
              className="text-xs text-ink-muted hover:text-neon-cyan transition-colors flex items-center gap-1 py-1"
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
              </svg>
              Reply
            </button>
          )}
          {reply.is_accepted && (
            <span className="ml-auto text-xs text-emerald-400 flex items-center gap-1 shrink-0">
              ✓ {locale === 'tr' ? 'En İyi Yanıt' : locale === 'es' ? 'Mejor Respuesta' : locale === 'de' ? 'Beste Antwort' : 'Best Answer'}
            </span>
          )}
        </div>

        {showReplyEditor && (
          <div className="mt-3 pt-3 border-t border-white/5">
            <ReplyEditor
              threadId={threadId}
              parentId={reply.id}
              locale={locale}
              onSuccess={() => { setShowReplyEditor(false); onReplyAdded?.(); }}
              onCancel={() => setShowReplyEditor(false)}
              placeholder={`Reply to ${author?.display_name ?? author?.username ?? 'this comment'}...`}
            />
          </div>
        )}
      </div>

      {reply.children && reply.children.length > 0 && (
        <div className="mt-2 space-y-2">
          {reply.children.map(child => (
            <ReplyCard
              key={child.id}
              reply={child}
              locale={locale}
              threadId={threadId}
              isLocked={isLocked}
              depth={depth + 1}
              onReplyAdded={onReplyAdded}
            />
          ))}
        </div>
      )}
    </div>
  );
}
