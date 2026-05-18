import { getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { routing } from '@/i18n/routing';
import { getForumCategories, getHotThreads } from '@/lib/forum';
import { getCurrentUser } from '@/lib/auth';
import { forumPath, theoriesPath } from '@/lib/paths';
import { SITE_URL } from '@/lib/seo';
import ThreadCard from '@/components/forum/ThreadCard';
import type { Locale } from '@/types';

interface Props {
  params: Promise<{ locale: string }>;
}

export async function generateStaticParams() {
  return routing.locales.map(locale => ({ locale }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'forum' });
  return {
    title: t('title'),
    description: t('subtitle'),
    alternates: { canonical: `${SITE_URL}/${locale}/forum` },
  };
}

export default async function ForumPage({ params }: Props) {
  const { locale } = await params;
  if (!routing.locales.includes(locale as Locale)) notFound();
  const loc = locale as Locale;

  const fp = forumPath(loc);
  const tp = theoriesPath(loc);

  const t = await getTranslations({ locale, namespace: 'forum' });
  const [categories, hotThreads, user] = await Promise.all([
    getForumCategories(),
    getHotThreads(6),
    getCurrentUser(),
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'DiscussionForumPosting',
          name: 'GTAViceNews Community Forum',
          url: `${SITE_URL}/${locale}/${fp}`,
        })}}
      />

      {/* Hero */}
      <section className="relative pt-20 pb-10 overflow-hidden">
        <div className="absolute inset-0 grid-bg opacity-8 pointer-events-none" aria-hidden />
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="font-mono text-[0.62rem] tracking-[0.35em] uppercase text-neon-cyan">Community</span>
                <span className="text-ink-muted">·</span>
                <span className="font-mono text-[0.62rem] tracking-[0.35em] uppercase text-ink-muted">Forum</span>
              </div>
              <h1 className="font-display text-4xl sm:text-5xl tracking-wider text-neon-yellow mb-1">
                {t('title').toUpperCase()}
              </h1>
              <p className="text-ink-muted text-sm">{t('subtitle')}</p>
            </div>
            {user && (
              <a href={`/${loc}/${fp}/create`} className="btn-neon text-sm py-2.5 px-5 shrink-0">
                + {t('newThread')}
              </a>
            )}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">

          {/* Categories */}
          <div className="lg:col-span-2">
            <h2 className="font-display text-xl tracking-widest text-neon-cyan uppercase mb-4">
              {t('categories')}
            </h2>

            {categories.length === 0 ? (
              <div className="glass rounded-xl p-10 border border-white/8 text-center text-ink-muted">
                No categories configured yet.
              </div>
            ) : (
              <div className="space-y-2 sm:space-y-3">
                {categories.map(cat => {
                  const catName = (cat[`name_${loc}`] as string) ?? cat.name_en;
                  const catDesc = (cat[`description_${loc}`] as string) ?? cat.description_en;
                  return (
                    <a
                      key={cat.id}
                      href={`/${loc}/${fp}/${cat.slug}`}
                      className="group flex items-start gap-3 sm:gap-4 glass rounded-xl p-4 sm:p-5 border border-white/8 hover:border-neon-cyan/25 transition-all duration-300 hover:shadow-[0_0_20px_rgba(93,242,255,0.05)]"
                    >
                      <span
                        className="text-2xl w-11 h-11 flex items-center justify-center rounded-xl shrink-0 transition-transform group-hover:scale-110"
                        style={{ background: `${cat.color}15`, border: `1px solid ${cat.color}25` }}
                      >
                        {cat.icon}
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <h3 className="font-display text-lg tracking-wide text-ink group-hover:text-neon-yellow transition-colors">
                            {catName}
                          </h3>
                          <span className="text-xs text-ink-muted tabular-nums shrink-0">
                            {cat.thread_count} threads
                          </span>
                        </div>
                        {catDesc && (
                          <p className="text-xs text-ink-muted mt-0.5 line-clamp-1 sm:line-clamp-none">{catDesc}</p>
                        )}
                      </div>
                      <svg className="w-4 h-4 text-ink-muted group-hover:text-neon-cyan group-hover:translate-x-1 transition-all shrink-0 mt-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M9 18l6-6-6-6"/>
                      </svg>
                    </a>
                  );
                })}
              </div>
            )}
          </div>

          {/* Sidebar */}
          <aside className="space-y-5">
            {/* Hot threads */}
            <div>
              <h2 className="font-display text-lg tracking-widest text-neon-pink uppercase mb-3">
                🔥 Hot Discussions
              </h2>
              {hotThreads.length > 0 ? (
                <div className="space-y-2">
                  {hotThreads.map(thread => (
                    <ThreadCard
                      key={thread.id}
                      thread={thread}
                      locale={loc}
                      categorySlug={thread.category?.slug ?? 'general'}
                      showCategory
                      compact
                    />
                  ))}
                </div>
              ) : (
                <div className="glass rounded-xl p-6 border border-white/8 text-center text-sm text-ink-muted">
                  No hot discussions yet.
                </div>
              )}
            </div>

            {/* Quick links */}
            <div className="glass rounded-xl p-4 border border-white/8">
              <h3 className="font-display text-base tracking-wide text-neon-yellow mb-3">Quick Links</h3>
              <nav className="space-y-1">
                {[
                  { href: `/${loc}/${fp}/theories`, label: '🔍 Theory Discussions' },
                  { href: `/${loc}/${fp}/leaks`, label: '📡 Leaks & Rumors' },
                  { href: `/${loc}/${fp}/characters`, label: '👤 Characters' },
                  { href: `/${loc}/${tp}`, label: '🧠 Theory Hub' },
                  { href: `/${loc}/leaderboard`, label: '🏆 Leaderboard' },
                ].map(link => (
                  <a
                    key={link.href}
                    href={link.href}
                    className="block text-sm text-ink-muted hover:text-neon-cyan transition-colors py-1.5 border-b border-white/4 last:border-0"
                  >
                    {link.label}
                  </a>
                ))}
              </nav>
            </div>

            {/* Auth CTA */}
            {!user && (
              <div className="glass rounded-xl p-4 border border-neon-cyan/15 text-center">
                <p className="text-sm text-ink-muted mb-3">Join to post and vote</p>
                <div className="flex flex-col gap-2">
                  <a href={`/${loc}/auth/register`} className="btn-neon text-sm py-2">Create Account</a>
                  <a href={`/${loc}/auth/login`} className="btn-ghost text-sm py-2">Sign In</a>
                </div>
              </div>
            )}
          </aside>
        </div>
      </div>
    </>
  );
}
