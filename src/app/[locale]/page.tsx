import { Suspense } from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { isLocale } from '@/config/locales';
import { getHomeFeed, getGames, type ArticleCard } from '@/lib/db/queries';
import { baseMetadata, staticAlternates, websiteSchema, organizationSchema, jsonLd } from '@/lib/seo';
import { LeadStory, StoryCard, StoryRow, Section, EmptyState } from '@/components/ui/primitives';
import AdSlot from '@/components/ads/AdSlot';

/**
 * The homepage.
 *
 * ISR at 120 seconds. Every reader in that window is served the same cached
 * HTML from the CDN, so a traffic spike costs one render rather than one per
 * visitor — which is the entire answer to "what happens when Reddit finds us"
 * (#28, #117). Publication calls revalidateTag, so a genuinely breaking story
 * does not wait out the window (#118).
 */
export const revalidate = 120;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'site' });

  return baseMetadata({
    title: `${t('name')} — ${t('tagline')}`,
    description: t('description'),
    path: `/${locale}`,
    locale,
    alternates: staticAlternates(''),
  });
}

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(websiteSchema(locale)) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(organizationSchema()) }} />
      <Suspense fallback={<HomeSkeleton />}>
        <HomeContent locale={locale} />
      </Suspense>
    </>
  );
}

async function HomeContent({ locale }: { locale: string }) {
  const [feed, games, t, tc] = await Promise.all([
    getHomeFeed(locale),
    getGames(),
    getTranslations({ locale, namespace: 'home' }),
    getTranslations({ locale, namespace: 'nav' }),
  ]);

  const gameName = (key: string | null) =>
    key ? games.find(g => g.key === key)?.short_name : undefined;

  if (!feed.lead) {
    return (
      <div className="container-page">
        <EmptyState title={t('empty')} body={t('emptyBody')} />
      </div>
    );
  }

  return (
    <div className="container-page py-6 sm:py-8">
      {/* The lead block. No hero image, no countdown, no gradient: the first
          thing on the page is the most important story, which is what a
          reader arriving at a news site is looking for. */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-8 lg:gap-10">
        <div>
          <LeadStory article={feed.lead} locale={locale} gameName={gameName(feed.lead.game_key)} />

          {feed.top.length > 0 && (
            <div className="mt-8 pt-8 border-t border-border grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-8">
              {feed.top.map(a => (
                <StoryCard key={a.id} article={a} locale={locale} gameName={gameName(a.game_key)} />
              ))}
            </div>
          )}
        </div>

        {/* Latest rail. Headlines only — a scannable column of what just
            happened, which is the second question every reader has. */}
        <aside>
          <div className="section-head">
            <h2>{t('latest')}</h2>
            <Link href={`/${locale}/news`}>{t('allNews')} →</Link>
          </div>
          <div>
            {feed.latest.slice(0, 8).map(a => (
              <StoryRow key={a.id} article={a} locale={locale} gameName={gameName(a.game_key)} />
            ))}
          </div>
          <AdSlot placement="sidebar" className="hidden lg:block" />
        </aside>
      </div>

      {feed.gta6.length > 0 && (
        <Section
          title={tc('gta6')}
          href={`/${locale}/games/gta-6`}
          linkLabel={tc('gta6')}
          className="mt-12 sm:mt-16"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-8">
            {feed.gta6.map(a => (
              <StoryCard key={a.id} article={a} locale={locale} />
            ))}
          </div>
        </Section>
      )}

      <AdSlot placement="feed-inline" />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-12 mt-4">
        {feed.online.length > 0 && (
          <Section title={tc('online')} href={`/${locale}/games/gta-online`} linkLabel={tc('online')}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-8">
              {feed.online.map(a => <StoryCard key={a.id} article={a} locale={locale} />)}
            </div>
          </Section>
        )}

        {feed.classic.length > 0 && (
          <Section title={t('classic')} href={`/${locale}/games`} linkLabel={tc('games')}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-8">
              {feed.classic.map(a => (
                <StoryCard key={a.id} article={a} locale={locale} gameName={gameName(a.game_key)} />
              ))}
            </div>
          </Section>
        )}
      </div>

      {feed.guides.length > 0 && (
        <Section
          title={t('guides')}
          href={`/${locale}/guides`}
          linkLabel={t('allGuides')}
          className="mt-12 sm:mt-16"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-8">
            {feed.guides.map(a => <StoryCard key={a.id} article={a} locale={locale} />)}
          </div>
        </Section>
      )}

      {feed.latest.length > 8 && (
        <Section title={t('moreNews')} href={`/${locale}/news`} linkLabel={t('allNews')} className="mt-12 sm:mt-16">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10">
            {feed.latest.slice(8).map((a: ArticleCard) => (
              <StoryRow key={a.id} article={a} locale={locale} gameName={gameName(a.game_key)} />
            ))}
          </div>
        </Section>
      )}
    </div>
  );
}

/** Mirrors the real layout's proportions so the swap is not a visible jump. */
function HomeSkeleton() {
  return (
    <div className="container-page py-6 sm:py-8">
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-8">
        <div>
          <div className="skeleton aspect-video w-full" />
          <div className="skeleton h-10 w-4/5 mt-5" />
          <div className="skeleton h-5 w-3/5 mt-3" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mt-8">
            {[0, 1].map(i => (
              <div key={i}>
                <div className="skeleton aspect-video w-full" />
                <div className="skeleton h-6 w-4/5 mt-3" />
              </div>
            ))}
          </div>
        </div>
        <div className="space-y-4">
          {[0, 1, 2, 3, 4, 5].map(i => <div key={i} className="skeleton h-14 w-full" />)}
        </div>
      </div>
    </div>
  );
}
