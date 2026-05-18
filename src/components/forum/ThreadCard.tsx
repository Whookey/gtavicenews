import { formatDistanceToNow } from 'date-fns';
import { cn } from '@/lib/utils';
import { forumPath } from '@/lib/paths';
import type { ForumThread, Locale } from '@/types';
import { getRankName } from '@/types';

interface ThreadCardProps {
  thread: ForumThread;
  locale: Locale;
  categorySlug: string;
  showCategory?: boolean;
  compact?: boolean;
}

// Pure locale-based label lookups — no hardcoded English
function L(locale: Locale, tr: string, es: string, de: string, en: string) {
  return locale === 'tr' ? tr : locale === 'es' ? es : locale === 'de' ? de : en;
}

export default function ThreadCard({ thread, locale, categorySlug, showCategory, compact }: ThreadCardProps) {
  const author = thread.author;
  const href = `/${locale}/${forumPath(locale)}/${categorySlug}/${thread.id}`;

  const pinnedLabel    = L(locale, 'Sabitlenmiş', 'Anclado',       'Angeheftet',   'Pinned');
  const featuredLabel  = L(locale, 'Öne Çıkan',   'Destacado',     'Hervorgehoben','Featured');

  return (
    <article className={cn(
      'group relative glass rounded-xl border border-white/8 transition-all duration-300',
      'hover:border-neon-cyan/25 hover:shadow-[0_0_16px_rgba(93,242,255,0.05)]',
      thread.is_pinned && 'border-neon-yellow/15',
      compact ? 'p-3' : 'p-4 sm:p-5',
    )}>
      {/* Badges */}
      <div className="flex flex-wrap items-center gap-1.5 mb-2">
        {thread.is_pinned && (
          <span className="inline-flex items-center gap-1 rounded-full bg-neon-yellow/10 border border-neon-yellow/25 px-2 py-0.5 text-[0.58rem] font-mono tracking-widest text-neon-yellow uppercase">
            📌 {pinnedLabel}
          </span>
        )}
        {thread.is_featured && (
          <span className="inline-flex items-center gap-1 rounded-full bg-neon-pink/10 border border-neon-pink/25 px-2 py-0.5 text-[0.58rem] font-mono tracking-widest text-neon-pink uppercase">
            ⭐ {featuredLabel}
          </span>
        )}
        {thread.is_locked && (
          <span className="inline-flex items-center gap-1 rounded-full bg-white/5 border border-white/10 px-2 py-0.5 text-[0.58rem] font-mono tracking-widest text-ink-muted">
            🔒
          </span>
        )}
        {showCategory && thread.category && (
          <span
            className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[0.58rem] font-mono tracking-widest uppercase border"
            style={{
              backgroundColor: `${thread.category.color}15`,
              color: thread.category.color,
              borderColor: `${thread.category.color}35`,
            }}
          >
            {thread.category.icon}{' '}
            {thread.category[`name_${locale}` as keyof typeof thread.category] as string ?? thread.category.name_en}
          </span>
        )}
        {thread.tags.slice(0, compact ? 1 : 3).map(tag => (
          <span key={tag} className="rounded-full bg-white/4 border border-white/8 px-2 py-0.5 text-[0.58rem] font-mono tracking-wider text-ink-muted">
            #{tag}
          </span>
        ))}
      </div>

      {/* Title */}
      <a href={href} className="block mb-2">
        <h3 className={cn(
          'font-display tracking-wide text-ink group-hover:text-neon-yellow transition-colors leading-snug line-clamp-2',
          compact ? 'text-base' : 'text-lg sm:text-xl'
        )}>
          {thread.title}
        </h3>
      </a>

      {/* Author + time */}
      <div className="flex items-center gap-2 text-[0.7rem] text-ink-muted flex-wrap mb-2">
        {author && (
          <a
            href={`/${locale}/profile/${author.username}`}
            className="flex items-center gap-1.5 hover:text-neon-cyan transition-colors min-w-0"
          >
            {author.avatar_url ? (
              <img src={author.avatar_url} alt="" className="w-4 h-4 rounded-full object-cover shrink-0" loading="lazy" />
            ) : (
              <span className="w-4 h-4 rounded-full bg-neon-gradient flex items-center justify-center text-[0.5rem] font-bold text-bg shrink-0">
                {(author.display_name ?? author.username)[0].toUpperCase()}
              </span>
            )}
            <span className="font-medium text-ink truncate max-w-[100px]">{author.display_name ?? author.username}</span>
          </a>
        )}
        <span className="shrink-0">·</span>
        <time dateTime={thread.created_at} className="tabular-nums shrink-0">
          {formatDistanceToNow(new Date(thread.created_at), { addSuffix: true })}
        </time>
      </div>

      {/* Stats */}
      <div className="flex items-center gap-3 text-[0.7rem] text-ink-muted">
        <span className="flex items-center gap-1 tabular-nums">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
          </svg>
          {thread.reply_count}
        </span>
        <span className="flex items-center gap-1 tabular-nums">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>
          </svg>
          {thread.view_count}
        </span>
        <span className={cn(
          'flex items-center gap-1 font-medium tabular-nums',
          thread.vote_score > 0 ? 'text-neon-yellow' : thread.vote_score < 0 ? 'text-red-400' : ''
        )}>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3H14z"/>
          </svg>
          {thread.vote_score > 0 ? '+' : ''}{thread.vote_score}
        </span>
      </div>
    </article>
  );
}
