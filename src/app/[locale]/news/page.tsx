import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { isLocale } from '@/config/locales';
import { getLatestArticles, getGames } from '@/lib/db/queries';
import { baseMetadata, staticAlternates } from '@/lib/seo';
import { StoryCard, Section, Breadcrumbs, EmptyState } from '@/components/ui/primitives';
import AdSlot from '@/components/ads/AdSlot';

export const revalidate = 120;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const [t, ts] = await Promise.all([
    getTranslations({ locale, namespace: 'nav' }),
    getTranslations({ locale, namespace: 'site' }),
  ]);
  return baseMetadata({
    title: t('news'),
    description: ts('description'),
    path: `/${locale}/news`,
    locale,
    alternates: staticAlternates('/news'),
  });
}

export default async function NewsIndex({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);

  const [articles, games, t, th] = await Promise.all([
    getLatestArticles(locale, 48),
    getGames(),
    getTranslations({ locale, namespace: 'nav' }),
    getTranslations({ locale, namespace: 'home' }),
  ]);

  const gameName = (key: string | null) => (key ? games.find(g => g.key === key)?.short_name : undefined);

  return (
    <div className="container-page py-6 sm:py-8">
      <Breadcrumbs items={[{ name: th('latest'), href: `/${locale}` }, { name: t('news') }]} />

      <Section title={t('news')}>
        {articles.length === 0 ? (
          <EmptyState title={th('empty')} body={th('emptyBody')} />
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-9">
              {articles.slice(0, 9).map(a => (
                <StoryCard key={a.id} article={a} locale={locale} gameName={gameName(a.game_key)} />
              ))}
            </div>

            {articles.length > 9 && (
              <>
                <AdSlot placement="feed-inline" />
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-9">
                  {articles.slice(9).map(a => (
                    <StoryCard key={a.id} article={a} locale={locale} gameName={gameName(a.game_key)} />
                  ))}
                </div>
              </>
            )}
          </>
        )}
      </Section>
    </div>
  );
}
