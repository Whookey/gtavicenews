import { getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { routing } from '@/i18n/routing';
import { getForumCategory, getThreadsByCategory, getForumCategories } from '@/lib/forum';
import { forumPath } from '@/lib/paths';
import { SITE_URL } from '@/lib/seo';
import ThreadCard from '@/components/forum/ThreadCard';
import AuthAwareCTA from '@/components/auth/AuthAwareCTA';
import type { Locale, ForumCategory } from '@/types';
import { cn } from '@/lib/utils';

interface Props {
  params: Promise<{ locale: string; category: string }>;
  searchParams: Promise<{ sort?: string; page?: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, category } = await params;
  const cat = await getForumCategory(category);
  if (!cat) return { title: 'Not Found' };
  const catName = cat[`name_${locale}` as keyof typeof cat] as string ?? cat.name_en;
  return {
    title: `${catName} — Forum | GTAViceNews`,
    description: cat[`description_${locale}` as keyof typeof cat] as string ?? cat.description_en ?? '',
    alternates: { canonical: `${SITE_URL}/${locale}/forum/${category}` },
  };
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const { locale, category } = await params;
  const { sort = 'hot', page = '1' } = await searchParams;

  if (!routing.locales.includes(locale as Locale)) notFound();
  const loc = locale as Locale;
  const fp = forumPath(loc);
  const t = await getTranslations({ locale: loc, namespace: 'forum' });

  const [cat, allCategories] = await Promise.all([
    getForumCategory(category),
    getForumCategories(),
  ]);

  if (!cat) notFound();

  const sortVal = (sort === 'new' || sort === 'top') ? sort : 'hot';
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const { threads, total } = await getThreadsByCategory(cat.id, loc, sortVal, pageNum, 20);

  const catName = cat[`name_${loc}` as keyof typeof cat] as string ?? cat.name_en;
  const catDesc = cat[`description_${loc}` as keyof typeof cat] as string ?? cat.description_en;
  const totalPages = Math.ceil(total / 20);

  const SORT_TABS = [
    { key: 'hot', label: t('hotSort') },
    { key: 'new', label: t('newSort') },
    { key: 'top', label: t('topSort') },
  ] as const;

  return (
    <div className="min-h-screen pt-20 pb-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex gap-6 lg:gap-8">

          {/* ── LEFT SIDEBAR ────────────────────────────────────────────── */}
          <aside className="hidden lg:flex flex-col gap-3 w-56 xl:w-64 shrink-0">
            {/* Create button */}
            <AuthAwareCTA
              locale={loc}
              guestContent={
                <a href={`/${loc}/auth/register`} className="btn-neon w-full text-sm py-2.5 text-center block">
                  + {t('joinToPost')}
                </a>
              }
              authContent={
                <a href={`/${loc}/${fp}/create`} className="btn-neon w-full text-sm py-2.5 text-center block">
                  + {t('newThread')}
                </a>
              }
            />

            {/* Category list */}
            <div className="glass rounded-xl border border-white/8 overflow-hidden">
              <div className="px-3 py-2.5 border-b border-white/6">
                <span className="font-mono text-[0.6rem] uppercase tracking-[0.3em] text-ink-muted">
                  {t('browseCategories')}
                </span>
              </div>
              <nav>
                {allCategories.map((c: ForumCategory) => {
                  const name = c[`name_${loc}` as keyof typeof c] as string ?? c.name_en;
                  const isActive = c.slug === category;
                  return (
                    <a
                      key={c.id}
                      href={`/${loc}/${fp}/${c.slug}`}
                      className={cn(
                        'flex items-center gap-2.5 px-3 py-2.5 text-sm transition-all border-l-2',
                        'hover:bg-white/4',
                        isActive
                          ? 'border-neon-cyan/70 bg-neon-cyan/5 text-neon-cyan'
                          : 'border-transparent text-ink-muted hover:text-ink',
                      )}
                    >
                      <span
                        className="text-base w-7 h-7 flex items-center justify-center rounded-lg shrink-0"
                        style={{ background: `${c.color}18` }}
                      >
                        {c.icon}
                      </span>
                      <span className="truncate leading-tight">{name}</span>
                      {c.thread_count > 0 && (
                        <span className="ml-auto font-mono text-[0.58rem] text-ink-muted tabular-nums shrink-0">
                          {c.thread_count}
                        </span>
                      )}
                    </a>
                  );
                })}
              </nav>
            </div>
          </aside>

          {/* ── MAIN CONTENT ────────────────────────────────────────────── */}
          <div className="flex-1 min-w-0">

            {/* Category header */}
            <div className="flex items-start justify-between gap-3 flex-wrap mb-5">
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className="text-2xl w-11 h-11 flex items-center justify-center rounded-xl shrink-0"
                  style={{ background: `${cat.color}18`, border: `1px solid ${cat.color}30` }}
                >
                  {cat.icon}
                </span>
                <div className="min-w-0">
                  <h1 className="font-display text-2xl sm:text-3xl tracking-wider text-neon-yellow leading-tight">{catName}</h1>
                  {catDesc && <p className="text-xs text-ink-muted mt-0.5 line-clamp-1">{catDesc}</p>}
                  <p className="text-[0.65rem] text-ink-muted mt-0.5 tabular-nums">{total} {t('threads')}</p>
                </div>
              </div>

              {/* Mobile create button */}
              <div className="lg:hidden">
                <AuthAwareCTA
                  locale={loc}
                  guestContent={
                    <a href={`/${loc}/auth/register`} className="btn-ghost text-xs px-3 py-2">
                      {t('joinToPost')}
                    </a>
                  }
                  authContent={
                    <a href={`/${loc}/${fp}/create?category=${cat.slug}`} className="btn-neon text-xs px-3 py-2">
                      + {t('newThread')}
                    </a>
                  }
                />
              </div>
            </div>

            {/* Mobile category pills */}
            <div className="lg:hidden flex gap-1.5 mb-4 overflow-x-auto pb-1 scrollbar-hide">
              {allCategories.map((c: ForumCategory) => {
                const name = c[`name_${loc}` as keyof typeof c] as string ?? c.name_en;
                const isActive = c.slug === category;
                return (
                  <a
                    key={c.id}
                    href={`/${loc}/${fp}/${c.slug}`}
                    className={cn(
                      'flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs border whitespace-nowrap shrink-0 transition-all',
                      isActive
                        ? 'border-neon-cyan/50 bg-neon-cyan/10 text-neon-cyan'
                        : 'border-white/10 text-ink-muted hover:border-white/20 hover:text-ink',
                    )}
                  >
                    <span>{c.icon}</span>
                    <span>{name}</span>
                  </a>
                );
              })}
            </div>

            {/* Sort tabs */}
            <div className="flex items-center gap-1 mb-4">
              {SORT_TABS.map(s => (
                <a
                  key={s.key}
                  href={`/${loc}/${fp}/${category}?sort=${s.key}`}
                  className={cn(
                    'px-3 py-1.5 rounded-full text-xs font-mono tracking-wider border transition-all',
                    sortVal === s.key
                      ? 'bg-neon-cyan/10 border-neon-cyan/40 text-neon-cyan'
                      : 'border-white/10 text-ink-muted hover:border-white/20 hover:text-ink'
                  )}
                >
                  {s.label}
                </a>
              ))}
            </div>

            {/* Thread list */}
            {threads.length > 0 ? (
              <>
                <div className="space-y-2.5">
                  {threads.map(thread => (
                    <ThreadCard
                      key={thread.id}
                      thread={thread}
                      locale={loc}
                      categorySlug={category}
                    />
                  ))}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-center gap-2 mt-8">
                    {pageNum > 1 && (
                      <a href={`/${loc}/${fp}/${category}?sort=${sortVal}&page=${pageNum - 1}`} className="btn-ghost text-sm px-4 py-2">
                        {t('prevPage')}
                      </a>
                    )}
                    <span className="text-sm text-ink-muted px-3 tabular-nums">
                      {t('page')} {pageNum} {t('of')} {totalPages}
                    </span>
                    {pageNum < totalPages && (
                      <a href={`/${loc}/${fp}/${category}?sort=${sortVal}&page=${pageNum + 1}`} className="btn-ghost text-sm px-4 py-2">
                        {t('nextPage')}
                      </a>
                    )}
                  </div>
                )}
              </>
            ) : (
              <div className="glass rounded-2xl p-12 border border-white/8 text-center">
                <p className="text-4xl mb-3">💬</p>
                <h2 className="font-display text-xl text-neon-yellow mb-2">{t('noThreads')}</h2>
                <p className="text-ink-muted mb-6 text-sm">{t('noThreadsText')}</p>
                <AuthAwareCTA
                  locale={loc}
                  guestContent={
                    <div>
                      <p className="text-xs text-ink-muted mb-3">{t('joinToPostDesc')}</p>
                      <a href={`/${loc}/auth/register`} className="btn-neon text-sm">{t('joinToPost')}</a>
                    </div>
                  }
                  authContent={
                    <a href={`/${loc}/${fp}/create?category=${cat.slug}`} className="btn-neon text-sm">
                      + {t('newThread')}
                    </a>
                  }
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
