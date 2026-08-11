import { getTranslations } from 'next-intl/server';
import type { Metadata } from 'next';
import { routing } from '@/i18n/routing';
import { getForumCategories, getThreadsByCategory, getAllThreads } from '@/lib/forum';
import { forumPath } from '@/lib/paths';
import { SITE_URL } from '@/lib/seo';
import { sectionRobots } from '@/lib/section-index';
import ThreadCard from '@/components/forum/ThreadCard';
import AuthAwareCTA from '@/components/auth/AuthAwareCTA';
import MiamiPageBanner from '@/components/ui/MiamiPageBanner';
import { cn } from '@/lib/utils';
import type { Locale, ForumCategory, ForumThread } from '@/types';

interface Props {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ category?: string; sort?: string }>;
}

export async function generateStaticParams() {
  return routing.locales.map(locale => ({ locale }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'forum' });
  return {
    title: `${t('title')} | GTAViceNews`,
    description: t('subtitle'),
    alternates: {
      canonical: `${SITE_URL}/${locale}/${forumPath(locale as Locale)}`,
      languages: Object.fromEntries(
        routing.locales.map(l => [l, `${SITE_URL}/${l}/${forumPath(l as Locale)}`])
      ),
    },
    // See the note in guides/page.tsx — deindexed while empty in this locale.
    robots: await sectionRobots('forum', locale as Locale),
  };
}

export default async function ForumPage({ params, searchParams }: Props) {
  const { locale } = await params;
  const { category: categorySlug, sort = 'hot' } = await searchParams;
  const loc = locale as Locale;
  const fp = forumPath(loc);
  const t = await getTranslations({ locale: loc, namespace: 'forum' });

  const sortVal = (sort === 'new' || sort === 'top') ? sort : 'hot';

  const allCategories = await getForumCategories();

  // Load threads: either from selected category or all (recent hot)
  let threads: ForumThread[] = [];
  let total = 0;

  if (categorySlug) {
    const cat = allCategories.find(c => c.slug === categorySlug);
    if (cat) {
      const res = await getThreadsByCategory(cat.id, loc, sortVal, 1, 30);
      threads = res.threads;
      total = res.total;
    }
  } else {
    const res = await getAllThreads(loc, sortVal, 30);
    threads = res.threads;
    total = res.total;
  }

  const SORT_TABS = [
    { key: 'hot', label: t('hotSort') },
    { key: 'new', label: t('newSort') },
    { key: 'top', label: t('topSort') },
  ] as const;

  const buildUrl = (params: { category?: string; sort?: string }) => {
    const qs = new URLSearchParams();
    if (params.category) qs.set('category', params.category);
    if (params.sort && params.sort !== 'hot') qs.set('sort', params.sort);
    const q = qs.toString();
    return `/${loc}/${fp}${q ? `?${q}` : ''}`;
  };

  return (
    <div className="min-h-screen pt-20 pb-20">
      <MiamiPageBanner
        eyebrow="GTA VI COMMUNITY"
        title={t('title')}
        subtitle={t('subtitle')}
        accent="#5df2ff"
        accent2="#a78bfa"
        size="sm"
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mt-8">

        {/* Header CTA */}
        <div className="flex justify-end mb-6">
          <AuthAwareCTA
            locale={loc}
            guestContent={
              <a href={`/${loc}/auth/register`} className="btn-neon text-sm px-4 py-2">
                + {t('joinToPost')}
              </a>
            }
            authContent={
              <a href={`/${loc}/${fp}/create`} className="btn-neon text-sm px-4 py-2">
                + {t('newThread')}
              </a>
            }
          />
        </div>

        {/* Category filter chips — Reddit style */}
        <div className="flex flex-wrap gap-2 mb-5 pb-4 border-b border-white/8">
          <a
            href={buildUrl({ sort: sortVal })}
            className={cn(
              'flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs border transition-all font-mono tracking-wider',
              !categorySlug
                ? 'border-neon-cyan/50 bg-neon-cyan/10 text-neon-cyan'
                : 'border-white/10 text-ink-muted hover:border-white/20 hover:text-ink'
            )}
          >
            🌐 {loc === 'tr' ? 'Tümü' : loc === 'es' ? 'Todo' : loc === 'de' ? 'Alle' : 'All'}
          </a>
          {allCategories.map((cat: ForumCategory) => {
            const name = cat[`name_${loc}` as keyof typeof cat] as string ?? cat.name_en;
            const isActive = categorySlug === cat.slug;
            return (
              <a
                key={cat.id}
                href={buildUrl({ category: cat.slug, sort: sortVal })}
                className={cn(
                  'flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs border transition-all font-mono tracking-wider',
                  isActive
                    ? 'text-white'
                    : 'border-white/10 text-ink-muted hover:border-white/20 hover:text-ink'
                )}
                style={isActive ? { background: `${cat.color}20`, borderColor: `${cat.color}60`, color: cat.color } : {}}
              >
                <span>{cat.icon}</span>
                <span>{name}</span>
                {cat.thread_count > 0 && (
                  <span className="ml-0.5 opacity-60">{cat.thread_count}</span>
                )}
              </a>
            );
          })}
        </div>

        <div className="flex gap-8">
          {/* Main feed */}
          <div className="flex-1 min-w-0">
            {/* Sort tabs */}
            <div className="flex items-center gap-1 mb-4">
              {SORT_TABS.map(s => (
                <a
                  key={s.key}
                  href={buildUrl({ category: categorySlug, sort: s.key })}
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
              <span className="ml-auto text-xs text-ink-muted tabular-nums">{total} {t('threads')}</span>
            </div>

            {threads.length > 0 ? (
              <div className="space-y-2.5">
                {threads.map(thread => {
                  const cat = thread.category as ForumCategory | null;
                  const slug = cat?.slug ?? 'general';
                  return (
                    <ThreadCard
                      key={thread.id}
                      thread={thread}
                      locale={loc}
                      categorySlug={slug}
                    />
                  );
                })}
              </div>
            ) : (
              <div className="glass rounded-2xl p-12 border border-white/8 text-center">
                <p className="text-4xl mb-3">💬</p>
                <h2 className="font-display text-xl text-neon-yellow mb-2">{t('noThreads')}</h2>
                <p className="text-ink-muted mb-6 text-sm">{t('noThreadsText')}</p>
                <AuthAwareCTA
                  locale={loc}
                  guestContent={
                    <a href={`/${loc}/auth/register`} className="btn-neon text-sm">{t('joinToPost')}</a>
                  }
                  authContent={
                    <a href={`/${loc}/${fp}/create`} className="btn-neon text-sm">
                      + {t('newThread')}
                    </a>
                  }
                />
              </div>
            )}
          </div>

          {/* Sidebar — category list (desktop) */}
          <aside className="hidden lg:flex flex-col gap-3 w-56 xl:w-64 shrink-0">
            <div className="glass rounded-xl border border-white/8 overflow-hidden sticky top-24">
              <div className="px-3 py-2.5 border-b border-white/6">
                <span className="font-mono text-[0.6rem] uppercase tracking-[0.3em] text-ink-muted">
                  {t('browseCategories')}
                </span>
              </div>
              <nav>
                <a
                  href={buildUrl({ sort: sortVal })}
                  className={cn(
                    'flex items-center gap-2.5 px-3 py-2.5 text-sm transition-all border-l-2',
                    'hover:bg-white/4',
                    !categorySlug
                      ? 'border-neon-cyan/70 bg-neon-cyan/5 text-neon-cyan'
                      : 'border-transparent text-ink-muted hover:text-ink'
                  )}
                >
                  <span className="text-base w-7 h-7 flex items-center justify-center rounded-lg shrink-0 bg-white/5">
                    🌐
                  </span>
                  <span className="truncate leading-tight">
                    {loc === 'tr' ? 'Tüm Kategoriler' : loc === 'es' ? 'Todas' : loc === 'de' ? 'Alle' : 'All Categories'}
                  </span>
                </a>
                {allCategories.map((cat: ForumCategory) => {
                  const name = cat[`name_${loc}` as keyof typeof cat] as string ?? cat.name_en;
                  const isActive = cat.slug === categorySlug;
                  return (
                    <a
                      key={cat.id}
                      href={buildUrl({ category: cat.slug, sort: sortVal })}
                      className={cn(
                        'flex items-center gap-2.5 px-3 py-2.5 text-sm transition-all border-l-2',
                        'hover:bg-white/4',
                        isActive
                          ? 'border-neon-cyan/70 bg-neon-cyan/5 text-neon-cyan'
                          : 'border-transparent text-ink-muted hover:text-ink'
                      )}
                    >
                      <span
                        className="text-base w-7 h-7 flex items-center justify-center rounded-lg shrink-0"
                        style={{ background: `${cat.color}18` }}
                      >
                        {cat.icon}
                      </span>
                      <span className="truncate leading-tight">{name}</span>
                      {cat.thread_count > 0 && (
                        <span className="ml-auto font-mono text-[0.58rem] text-ink-muted tabular-nums shrink-0">
                          {cat.thread_count}
                        </span>
                      )}
                    </a>
                  );
                })}
              </nav>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
