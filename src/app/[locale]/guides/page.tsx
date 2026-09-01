import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { isLocale } from '@/config/locales';
import { getGuides, getGames } from '@/lib/db/queries';
import { baseMetadata, staticAlternates } from '@/lib/seo';
import { StoryCard, Section, Breadcrumbs, EmptyState } from '@/components/ui/primitives';
import AdSlot from '@/components/ads/AdSlot';

export const revalidate = 300;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const [t, th] = await Promise.all([
    getTranslations({ locale, namespace: 'nav' }),
    getTranslations({ locale, namespace: 'home' }),
  ]);
  return baseMetadata({
    title: t('guides'),
    description: th('guides'),
    path: `/${locale}/guides`,
    locale,
    alternates: staticAlternates('/guides'),
  });
}

export default async function GuidesIndex({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);

  const [guides, games, t, th] = await Promise.all([
    getGuides(locale, 48),
    getGames(),
    getTranslations({ locale, namespace: 'nav' }),
    getTranslations({ locale, namespace: 'home' }),
  ]);

  return (
    <div className="container-page py-6 sm:py-8">
      <Breadcrumbs items={[{ name: th('latest'), href: `/${locale}` }, { name: t('guides') }]} />

      <Section title={t('guides')}>
        {guides.length === 0 ? (
          <EmptyState title={th('empty')} body={th('emptyBody')} />
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-9">
              {guides.slice(0, 9).map(a => (
                <StoryCard
                  key={a.id}
                  article={a}
                  locale={locale}
                  gameName={games.find(g => g.key === a.game_key)?.short_name}
                />
              ))}
            </div>
            {guides.length > 9 && (
              <>
                <AdSlot placement="feed-inline" />
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-9">
                  {guides.slice(9).map(a => (
                    <StoryCard
                      key={a.id}
                      article={a}
                      locale={locale}
                      gameName={games.find(g => g.key === a.game_key)?.short_name}
                    />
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
