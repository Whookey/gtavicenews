import { getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { routing } from '@/i18n/routing';
import { getForumCategory, getThreadsByCategory } from '@/lib/forum';
import { getCurrentUser } from '@/lib/auth';
import { SITE_URL } from '@/lib/seo';
import ThreadCard from '@/components/forum/ThreadCard';
import type { Locale } from '@/types';

interface Props {
  params: Promise<{ locale: string; category: string }>;
  searchParams: Promise<{ sort?: string; page?: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, category } = await params;
  const cat = await getForumCategory(category);
  if (!cat) return { title: 'Not Found' };
  const catName = (cat as Record<string, unknown>)[`name_${locale}`] as string ?? cat.name_en;
  return {
    title: `${catName} — Forum`,
    description: (cat as Record<string, unknown>)[`description_${locale}`] as string ?? cat.description_en ?? '',
    alternates: { canonical: `${SITE_URL}/${locale}/forum/${category}` },
  };
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const { locale, category } = await params;
  const { sort = 'hot', page = '1' } = await searchParams;

  if (!routing.locales.includes(locale as Locale)) notFound();
  const loc = locale as Locale;

  const [cat, user] = await Promise.all([
    getForumCategory(category),
    getCurrentUser(),
  ]);

  if (!cat) notFound();

  const sortVal = (sort === 'new' || sort === 'top') ? sort : 'hot';
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const { threads, total } = await getThreadsByCategory(cat.id, sortVal, pageNum, 20);

  const catName = (cat as Record<string, unknown>)[`name_${loc}`] as string ?? cat.name_en;
  const forumBase = loc === 'es' ? 'foro' : 'forum';

  return (
    <div className="min-h-screen pt-24 pb-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">

        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-sm text-ink-muted mb-6" aria-label="Breadcrumb">
          <a href={`/${loc}/${forumBase}`} className="hover:text-neon-cyan transition-colors">Forum</a>
          <span>›</span>
          <span className="text-ink">{catName}</span>
        </nav>

        {/* Header */}
        <div className="flex items-start justify-between gap-4 flex-wrap mb-8">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <span
                className="text-3xl w-12 h-12 flex items-center justify-center rounded-xl"
                style={{ background: `${cat.color}18`, border: `1px solid ${cat.color}30` }}
              >
                {cat.icon}
              </span>
              <div>
                <h1 className="font-display text-4xl tracking-wider text-neon-yellow">{catName}</h1>
                <p className="text-sm text-ink-muted">{total} threads</p>
              </div>
            </div>
          </div>
          {user && !cat.is_locked && (
            <a href={`/${loc}/${forumBase}/create?category=${cat.slug}`} className="btn-neon">
              + New Thread
            </a>
          )}
        </div>

        {/* Sort tabs */}
        <div className="flex items-center gap-1 mb-6">
          {(['hot', 'new', 'top'] as const).map(s => (
            <a
              key={s}
              href={`/${loc}/${forumBase}/${category}?sort=${s}`}
              className={`px-4 py-1.5 rounded-full text-sm font-mono tracking-wider border transition-all ${
                sortVal === s
                  ? 'bg-neon-cyan/10 border-neon-cyan/40 text-neon-cyan'
                  : 'border-white/10 text-ink-muted hover:border-white/20 hover:text-ink'
              }`}
            >
              {s === 'hot' ? '🔥 Hot' : s === 'new' ? '🆕 New' : '⭐ Top'}
            </a>
          ))}
        </div>

        {/* Thread list */}
        {threads.length > 0 ? (
          <div className="space-y-3">
            {threads.map(thread => (
              <ThreadCard
                key={thread.id}
                thread={thread}
                locale={loc}
                categorySlug={category}
              />
            ))}
          </div>
        ) : (
          <div className="glass rounded-2xl p-16 border border-white/8 text-center">
            <p className="text-4xl mb-4">💬</p>
            <h2 className="font-display text-2xl text-neon-yellow mb-2">No Threads Yet</h2>
            <p className="text-ink-muted mb-6">Be the first to start a discussion in {catName}!</p>
            {user ? (
              <a href={`/${loc}/${forumBase}/create?category=${cat.slug}`} className="btn-neon">
                Create First Thread
              </a>
            ) : (
              <a href={`/${loc}/auth/register`} className="btn-neon">
                Join to Post
              </a>
            )}
          </div>
        )}

        {/* Pagination */}
        {total > 20 && (
          <div className="flex items-center justify-center gap-2 mt-8">
            {pageNum > 1 && (
              <a href={`/${loc}/${forumBase}/${category}?sort=${sortVal}&page=${pageNum - 1}`} className="btn-ghost text-sm px-4 py-2">
                ← Previous
              </a>
            )}
            <span className="text-sm text-ink-muted px-4">
              Page {pageNum} of {Math.ceil(total / 20)}
            </span>
            {pageNum < Math.ceil(total / 20) && (
              <a href={`/${loc}/${forumBase}/${category}?sort=${sortVal}&page=${pageNum + 1}`} className="btn-ghost text-sm px-4 py-2">
                Next →
              </a>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
