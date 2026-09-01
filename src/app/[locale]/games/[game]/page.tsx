import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { isLocale, LOCALE_CODES } from '@/config/locales';
import { getGameBySlug, getGames, getArticlesForGame, getEntitiesForGame } from '@/lib/db/queries';
import {
  baseMetadata, staticAlternates, canonical,
  breadcrumbSchema, videoGameSchema, jsonLd,
} from '@/lib/seo';
import { LeadStory, StoryCard, StoryRow, Section, Breadcrumbs, EmptyState, formatDate } from '@/components/ui/primitives';
import AdSlot from '@/components/ads/AdSlot';

/**
 * Game hub.
 *
 * These are the pages meant to rank permanently for "GTA 6", "GTA Online" and
 * every other title in the series — an evergreen landing page that gathers the
 * news, the guides and the reference entities for one game, rather than a
 * category listing that is empty of meaning (#82, #133, #134).
 */
export const revalidate = 180;

/**
 * Pre-render every game hub in every language at build time.
 *
 * Thirteen games times four locales is 52 pages, which is cheap to build and
 * removes the cold-start render from the path of the highest-value URLs on the
 * site — including the one that will absorb a launch-day spike.
 */
export async function generateStaticParams() {
  const games = await getGames();
  return LOCALE_CODES.flatMap(locale => games.map(g => ({ locale, game: g.slug })));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; game: string }>;
}): Promise<Metadata> {
  const { locale, game: slug } = await params;
  const game = await getGameBySlug(slug);
  if (!game) return { title: 'Not found', robots: { index: false, follow: false } };

  const t = await getTranslations({ locale, namespace: 'games' });

  return baseMetadata({
    title: `${game.name} — news, guides and reference`,
    description: `${t('latestNews', { game: game.short_name })}. ${t('subtitle')}`,
    path: `/${locale}/games/${slug}`,
    locale,
    alternates: staticAlternates(`/games/${slug}`),
  });
}

export default async function GameHub({
  params,
}: {
  params: Promise<{ locale: string; game: string }>;
}) {
  const { locale, game: slug } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);

  const game = await getGameBySlug(slug);
  if (!game) notFound();

  const [articles, entities, t, tn] = await Promise.all([
    getArticlesForGame(locale, game.key, 30),
    getEntitiesForGame(game.key, locale),
    getTranslations({ locale, namespace: 'games' }),
    getTranslations({ locale, namespace: 'nav' }),
  ]);

  const isGuide = (ct: string) => ['guide', 'how_to', 'explainer', 'comparison', 'list', 'faq'].includes(ct);
  const news = articles.filter(a => !isGuide(a.content_type));
  const guides = articles.filter(a => isGuide(a.content_type));

  const byType = (type: string) => entities.filter(e => e.entity_type === type);

  const breadcrumbs = [
    { name: tn('home'), href: `/${locale}` },
    { name: t('title'), href: `/${locale}/games` },
    { name: game.short_name },
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLd(videoGameSchema({
            name: game.name,
            slug: game.slug,
            releaseDate: game.release_date,
            platforms: game.platforms,
          })),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLd(breadcrumbSchema(
            breadcrumbs.filter(b => b.href).map(b => ({ name: b.name, url: canonical(b.href!) })),
          )),
        }}
      />

      <div className="container-page py-6 sm:py-8">
        <Breadcrumbs items={breadcrumbs} />

        <header className="mb-8 pb-6 border-b-2 border-ink">
          <h1 className="text-step-5">{game.name}</h1>
          <dl className="meta mt-3">
            <div className="flex gap-1.5">
              <dt className="font-semibold text-ink-2">{t('releaseDate')}:</dt>
              <dd>{game.release_date ? formatDate(game.release_date, locale, { month: 'long' }) : t('unannounced')}</dd>
            </div>
            {game.platforms.length > 0 && (
              <div className="flex gap-1.5 meta-dot">
                <dt className="font-semibold text-ink-2">{t('platforms')}:</dt>
                <dd>{game.platforms.join(', ')}</dd>
              </div>
            )}
          </dl>
        </header>

        {articles.length === 0 ? (
          <EmptyState title={t('noArticles')} body={t('noArticlesBody')} />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-10 lg:gap-12">
            <div>
              {news[0] && <LeadStory article={news[0]} locale={locale} />}

              {news.length > 1 && (
                <div className="mt-8 pt-8 border-t border-border grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-8">
                  {news.slice(1, 7).map(a => (
                    <StoryCard key={a.id} article={a} locale={locale} />
                  ))}
                </div>
              )}

              {guides.length > 0 && (
                <Section title={t('guides', { game: game.short_name })} className="mt-12">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-8">
                    {guides.slice(0, 4).map(a => <StoryCard key={a.id} article={a} locale={locale} />)}
                  </div>
                </Section>
              )}

              {news.length > 7 && (
                <Section title={t('latestNews', { game: game.short_name })} className="mt-12">
                  <div>
                    {news.slice(7).map(a => <StoryRow key={a.id} article={a} locale={locale} />)}
                  </div>
                </Section>
              )}
            </div>

            {/* The reference rail. This is what makes a hub a hub rather than a
                category page: entity links that stay useful when the news on
                this page is a year old. */}
            <aside className="space-y-8">
              {(['character', 'location', 'vehicle', 'topic'] as const).map(type => {
                const items = byType(type);
                if (items.length === 0) return null;
                const heading =
                  type === 'character' ? t('characters')
                  : type === 'location' ? t('locations')
                  : type === 'vehicle' ? t('vehicles')
                  : t('reference');
                return (
                  <div key={type}>
                    <div className="section-head">
                      <h2>{heading}</h2>
                    </div>
                    <ul className="space-y-2">
                      {items.map(e => (
                        <li key={e.id}>
                          <Link
                            href={`/${locale}/gta/${e.entity_type}/${e.slug}`}
                            className="text-step-0 font-medium hover:text-accent"
                          >
                            {e.name}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
              <AdSlot placement="sidebar" />
            </aside>
          </div>
        )}
      </div>
    </>
  );
}
