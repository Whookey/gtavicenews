import { notFound } from 'next/navigation';
import { formatDistanceToNow } from 'date-fns';
import type { Metadata } from 'next';
import { routing } from '@/i18n/routing';
import { getThread, getThreadReplies, incrementThreadViews } from '@/lib/forum';
import { isBotRequest } from '@/lib/bot-detection';
import { SITE_URL } from '@/lib/seo';
import VoteButtons from '@/components/forum/VoteButtons';
import ThreadRepliesSection from '@/components/forum/ThreadRepliesSection';
import ThreadOwnerActions from '@/components/forum/ThreadOwnerActions';
import ExternalLinkWarning from '@/components/ui/ExternalLinkWarning';
import { getRankName } from '@/types';
import type { Locale } from '@/types';

interface Props {
  params: Promise<{ locale: string; category: string; threadId: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, threadId } = await params;
  const thread = await getThread(threadId);
  if (!thread) return { title: 'Thread Not Found' };
  return {
    title: thread.title,
    description: thread.body_html.replace(/<[^>]+>/g, '').slice(0, 160),
    alternates: { canonical: `${SITE_URL}/${locale}/forum/${thread.category?.slug}/${threadId}` },
    openGraph: {
      title: thread.title,
      type: 'article',
      publishedTime: thread.created_at,
      modifiedTime: thread.updated_at,
    },
  };
}

export default async function ThreadPage({ params }: Props) {
  const { locale, category, threadId } = await params;
  if (!routing.locales.includes(locale as Locale)) notFound();
  const loc = locale as Locale;

  const [thread, replies] = await Promise.all([
    getThread(threadId),
    getThreadReplies(threadId),
  ]);

  if (!thread) notFound();

  if (!(await isBotRequest())) {
    incrementThreadViews(thread.id);
  }

  const forumBase = loc === 'es' ? 'foro' : 'forum';
  const author = thread.author;
  const cat = thread.category;
  const catName = cat
    ? ((cat as Record<string, unknown>)[`name_${loc}`] as string ?? cat.name_en)
    : category;

  function L(tr: string, es: string, de: string, en: string) {
    return loc === 'tr' ? tr : loc === 'es' ? es : loc === 'de' ? de : en;
  }

  const pinnedLabel  = L('📌 Sabitlenmiş', '📌 Fijado', '📌 Angeheftet', '📌 Pinned');
  const featuredLabel = L('⭐ Öne Çıkan', '⭐ Destacado', '⭐ Vorgestellt', '⭐ Featured');
  const replyLabel   = L('yanıt', 'respuestas', 'Antworten', 'replies');
  const viewLabel    = L('görüntülenme', 'vistas', 'Aufrufe', 'views');
  const editedLabel  = L('düzenlendi', 'editado', 'bearbeitet', 'edited');

  const threadSchema = {
    '@context': 'https://schema.org',
    '@type': 'DiscussionForumPosting',
    headline: thread.title,
    datePublished: thread.created_at,
    dateModified: thread.updated_at,
    author: author ? { '@type': 'Person', name: author.display_name ?? author.username } : undefined,
    text: thread.body_html.replace(/<[^>]+>/g, '').slice(0, 500),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(threadSchema) }} />
      <ExternalLinkWarning locale={loc} />

      <div className="min-h-screen pt-20 pb-20">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">

          {/* Breadcrumb */}
          <nav className="flex items-center gap-2 text-sm text-ink-muted mb-6 flex-wrap" aria-label="Breadcrumb">
            <a href={`/${loc}/${forumBase}`} className="hover:text-neon-cyan transition-colors">Forum</a>
            <span>›</span>
            <a href={`/${loc}/${forumBase}/${category}`} className="hover:text-neon-cyan transition-colors">{catName}</a>
            <span>›</span>
            <span className="text-ink truncate max-w-[200px]">{thread.title}</span>
          </nav>

          {/* Thread header */}
          <div className="glass rounded-2xl border border-white/10 overflow-hidden mb-6">
            {/* Status badges */}
            <div className="px-6 pt-5 flex flex-wrap gap-2 mb-3">
              {thread.is_pinned && (
                <span className="text-[0.6rem] font-mono tracking-widest bg-neon-yellow/10 border border-neon-yellow/30 text-neon-yellow px-2 py-0.5 rounded-full uppercase">
                  {pinnedLabel}
                </span>
              )}
              {thread.is_featured && (
                <span className="text-[0.6rem] font-mono tracking-widest bg-neon-pink/10 border border-neon-pink/30 text-neon-pink px-2 py-0.5 rounded-full uppercase">
                  {featuredLabel}
                </span>
              )}
              {cat && (
                <span
                  className="text-[0.6rem] font-mono tracking-widest px-2 py-0.5 rounded-full uppercase"
                  style={{ background: `${cat.color}18`, color: cat.color, borderColor: `${cat.color}40`, border: '1px solid' }}
                >
                  {cat.icon} {catName}
                </span>
              )}
              {thread.tags.map(tag => (
                <span key={tag} className="text-[0.6rem] font-mono tracking-wider bg-white/4 border border-white/8 text-ink-muted px-2 py-0.5 rounded-full">
                  #{tag}
                </span>
              ))}
            </div>

            <div className="px-6 pb-6">
              <h1 className="font-display text-3xl sm:text-4xl tracking-wide text-neon-yellow mb-5 leading-snug">
                {thread.title}
              </h1>

              {/* Author meta */}
              {author && (
                <div className="flex items-center gap-3 mb-6 pb-5 border-b border-white/8">
                  {author.avatar_url ? (
                    <img src={author.avatar_url} alt={author.username} className="w-10 h-10 rounded-full object-cover ring-2 ring-neon-cyan/20" />
                  ) : (
                    <span className="w-10 h-10 rounded-full bg-neon-gradient flex items-center justify-center text-sm font-bold text-bg">
                      {(author.display_name ?? author.username)[0].toUpperCase()}
                    </span>
                  )}
                  <div className="flex-1 min-w-0">
                    <a href={`/${loc}/profile/${author.username}`} className="text-sm font-medium text-ink hover:text-neon-yellow transition-colors">
                      {author.display_name ?? author.username}
                    </a>
                    <div className="flex items-center gap-2 text-xs text-ink-muted flex-wrap">
                      <span className="text-neon-cyan">{getRankName(author.level)}</span>
                      <span>·</span>
                      <time dateTime={thread.created_at}>
                        {formatDistanceToNow(new Date(thread.created_at), { addSuffix: true })}
                      </time>
                      {thread.updated_at !== thread.created_at && (
                        <>
                          <span>·</span>
                          <span>{editedLabel} {formatDistanceToNow(new Date(thread.updated_at), { addSuffix: true })}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Thread body */}
              <div
                className="article-prose"
                dangerouslySetInnerHTML={{ __html: thread.body_html }}
              />

              {/* Actions */}
              <div className="flex items-center gap-4 mt-8 pt-5 border-t border-white/8 flex-wrap">
                <VoteButtons
                  targetId={thread.id}
                  targetType="thread"
                  initialScore={thread.vote_score}
                  userVote={thread.user_vote ?? null}
                  isLocked={thread.is_locked}
                  locale={loc}
                />
                <span className="flex items-center gap-1 text-sm text-ink-muted">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                  </svg>
                  {thread.reply_count} {replyLabel}
                </span>
                <span className="flex items-center gap-1 text-sm text-ink-muted">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>
                  </svg>
                  {thread.view_count} {viewLabel}
                </span>
                {/* Delete button — only visible to thread owner (client-side auth check) */}
                <div className="ml-auto">
                  <ThreadOwnerActions
                    threadId={thread.id}
                    authorId={thread.author_id}
                    locale={loc}
                    forumBase={forumBase}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Replies */}
          <ThreadRepliesSection
            threadId={thread.id}
            locale={loc}
            isLocked={thread.is_locked}
            initialReplies={replies}
            categorySlug={category}
            threadSlug={threadId}
          />
        </div>
      </div>
    </>
  );
}
