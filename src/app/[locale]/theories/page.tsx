import { getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { routing } from '@/i18n/routing';
import { getTheories, getFeaturedTheories, getTopTheorists } from '@/lib/theories';
import { getCurrentUser } from '@/lib/auth';
import { SITE_URL } from '@/lib/seo';
import TheoryCard from '@/components/theory/TheoryCard';
import { getRankName } from '@/types';
import type { Locale, UserProfile } from '@/types';

interface Props {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ sort?: string; page?: string }>;
}

export async function generateStaticParams() {
  return routing.locales.map(locale => ({ locale }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'theories' });
  return {
    title: t('title'),
    description: t('subtitle'),
    alternates: { canonical: `${SITE_URL}/${locale}/theories` },
  };
}

export default async function TheoriesPage({ params, searchParams }: Props) {
  const { locale } = await params;
  const { sort = 'hot', page = '1' } = await searchParams;
  if (!routing.locales.includes(locale as Locale)) notFound();
  const loc = locale as Locale;

  const t = await getTranslations({ locale, namespace: 'theories' });
  const sortVal = (sort === 'new' || sort === 'top') ? sort : 'hot';
  const pageNum = Math.max(1, parseInt(page, 10) || 1);

  const theoriesBase = loc === 'tr' ? 'teoriler' : loc === 'es' ? 'teorias' : loc === 'de' ? 'theorien' : 'theories';

  const [{ theories, total }, featured, topTheorists, user] = await Promise.all([
    getTheories(sortVal, pageNum, 18),
    pageNum === 1 ? getFeaturedTheories(3) : Promise.resolve([]),
    getTopTheorists(5),
    getCurrentUser(),
  ]);

  const theorySchema = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'GTA VI Theory Hub — GTAViceNews',
    description: t('subtitle'),
    url: `${SITE_URL}/${locale}/${theoriesBase}`,
  };

  const sortTabs = [
    { key: 'hot', label: t('sortHotLabel') },
    { key: 'new', label: t('sortNewLabel') },
    { key: 'top', label: t('sortTopLabel') },
  ] as const;

  const totalPages = Math.ceil(total / 18);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(theorySchema) }} />

      {/* Hero */}
      <section className="relative pt-20 pb-12 overflow-hidden">
        <div className="absolute inset-0 grid-bg opacity-10 pointer-events-none" aria-hidden />
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <div className="flex items-center gap-2 mb-3">
                <span className="live-dot" aria-hidden />
                <span className="font-mono text-[0.65rem] tracking-[0.35em] uppercase text-neon-yellow">{t('communityLabel')}</span>
              </div>
              <h1 className="font-display text-5xl sm:text-6xl tracking-wider text-neon-yellow mb-2">
                {t('hub')}
              </h1>
              <p className="text-ink-muted max-w-lg">{t('subtitle')}</p>
            </div>
            {user && (
              <a href={`/${loc}/${theoriesBase}/create`} className="btn-neon mt-4">
                🔍 {t('newTheory')}
              </a>
            )}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

          {/* Main */}
          <div className="lg:col-span-2">

            {/* Featured (first page only) */}
            {featured.length > 0 && (
              <div className="mb-8">
                <h2 className="font-display text-xl tracking-widest text-neon-cyan uppercase mb-4">
                  {t('featuredTitle')}
                </h2>
                <div className="grid gap-4">
                  {featured.map(theory => (
                    <TheoryCard key={theory.id} theory={theory} locale={loc} />
                  ))}
                </div>
                <hr className="border-white/8 my-8" />
              </div>
            )}

            {/* Sort tabs */}
            <div className="flex items-center gap-1 mb-6">
              {sortTabs.map(s => (
                <a
                  key={s.key}
                  href={`/${loc}/${theoriesBase}?sort=${s.key}`}
                  className={`px-4 py-1.5 rounded-full text-sm font-mono tracking-wider border transition-all ${
                    sortVal === s.key
                      ? 'bg-neon-yellow/10 border-neon-yellow/40 text-neon-yellow'
                      : 'border-white/10 text-ink-muted hover:border-white/20 hover:text-ink'
                  }`}
                >
                  {s.label}
                </a>
              ))}
              <span className="ml-auto text-sm text-ink-muted">{total} {t('countSuffix')}</span>
            </div>

            {/* Grid */}
            {theories.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {theories.map(theory => (
                  <TheoryCard key={theory.id} theory={theory} locale={loc} />
                ))}
              </div>
            ) : (
              <div className="glass rounded-2xl p-16 border border-white/8 text-center">
                <p className="text-5xl mb-4">🔍</p>
                <h2 className="font-display text-2xl text-neon-yellow mb-2">{t('noTheories')}</h2>
                <p className="text-ink-muted mb-6">{t('noTheoriesText')}</p>
                {user ? (
                  <a href={`/${loc}/${theoriesBase}/create`} className="btn-neon">{t('submitFirst')}</a>
                ) : (
                  <a href={`/${loc}/auth/register`} className="btn-neon">{t('joinToPost')}</a>
                )}
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 mt-8">
                {pageNum > 1 && (
                  <a href={`/${loc}/${theoriesBase}?sort=${sortVal}&page=${pageNum - 1}`} className="btn-ghost text-sm px-4 py-2">{t('prevPage')}</a>
                )}
                <span className="text-sm text-ink-muted px-4">{t('pageLabel')} {pageNum} {t('of')} {totalPages}</span>
                {pageNum < totalPages && (
                  <a href={`/${loc}/${theoriesBase}?sort=${sortVal}&page=${pageNum + 1}`} className="btn-ghost text-sm px-4 py-2">{t('nextPage')}</a>
                )}
              </div>
            )}
          </div>

          {/* Sidebar */}
          <aside className="space-y-6">
            {/* Top Theorists */}
            <div className="glass rounded-xl border border-white/8 p-5">
              <h3 className="font-display text-lg tracking-widest text-neon-pink uppercase mb-4">
                {t('topTheorists')}
              </h3>
              {topTheorists.length > 0 ? (
                <div className="space-y-3">
                  {(topTheorists as UserProfile[]).map((u, i) => (
                    <a
                      key={u.id}
                      href={`/${loc}/profile/${u.username}`}
                      className="flex items-center gap-3 hover:text-neon-yellow transition-colors group"
                    >
                      <span className="font-mono text-sm text-ink-muted w-5 tabular-nums">{i + 1}.</span>
                      {u.avatar_url ? (
                        <img src={u.avatar_url} alt={u.username} className="w-8 h-8 rounded-full object-cover ring-1 ring-white/10 group-hover:ring-neon-yellow/40 transition-all" />
                      ) : (
                        <span className="w-8 h-8 rounded-full bg-neon-gradient flex items-center justify-center text-xs font-bold text-bg">
                          {(u.display_name ?? u.username)[0].toUpperCase()}
                        </span>
                      )}
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-ink group-hover:text-neon-yellow transition-colors truncate">
                          {u.display_name ?? u.username}
                        </div>
                        <div className="text-xs text-neon-cyan">{getRankName(u.level)}</div>
                        <div className="text-xs text-ink-muted">{u.theory_count} {t('countSuffix')}</div>
                      </div>
                    </a>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-ink-muted text-center py-2">{t('noTheorists')}</p>
              )}
            </div>

            {/* How it works */}
            <div className="glass rounded-xl border border-white/8 p-5">
              <h3 className="font-display text-lg tracking-widest text-neon-yellow uppercase mb-4">{t('howItWorks')}</h3>
              <div className="space-y-3 text-sm text-ink-muted">
                <p>{t('howStep1')}</p>
                <p>{t('howStep2')}</p>
                <p>{t('howStep3')}</p>
                <p>{t('howStep4')}</p>
              </div>
            </div>

            {!user && (
              <div className="glass rounded-xl border border-neon-yellow/20 p-5 text-center">
                <p className="text-sm text-ink-muted mb-3">{t('joinDesc')}</p>
                <div className="flex flex-col gap-2">
                  <a href={`/${loc}/auth/register`} className="btn-neon text-sm py-2">{t('createAccount')}</a>
                  <a href={`/${loc}/auth/login`} className="btn-ghost text-sm py-2">{t('signIn')}</a>
                </div>
              </div>
            )}
          </aside>
        </div>
      </div>
    </>
  );
}
