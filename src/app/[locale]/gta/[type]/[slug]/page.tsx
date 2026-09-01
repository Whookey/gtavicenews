import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { isLocale } from '@/config/locales';
import { getEntity, getEntityArticles, getGames } from '@/lib/db/queries';
import { baseMetadata, staticAlternates, canonical, breadcrumbSchema, jsonLd } from '@/lib/seo';
import { StoryCard, Section, Breadcrumbs, EmptyState } from '@/components/ui/primitives';
import AdSlot from '@/components/ads/AdSlot';

/**
 * Entity pages — the evergreen half of the knowledge graph.
 *
 * A character or location page collects every story that discussed it, which
 * is the thing news alone cannot do: a story about Lucia is worth traffic for
 * two days, while "Lucia Caminos" is a query people will type for years. The
 * article body is not invented here — the page is assembled from articles that
 * each carry their own sources, so nothing on it is an unsourced assertion
 * (#25, #137).
 */
export const revalidate = 600;

const VALID_TYPES = new Set([
  'character', 'location', 'vehicle', 'weapon', 'mission',
  'organization', 'feature', 'easter_egg', 'topic',
]);

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; type: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, type, slug } = await params;
  const entity = await getEntity(locale, type, slug);
  if (!entity) return { title: 'Not found', robots: { index: false, follow: false } };

  return baseMetadata({
    title: entity.name,
    description: entity.summary ?? `${entity.name} — everything GTAViceNews has published, with sources.`,
    path: `/${locale}/gta/${type}/${slug}`,
    locale,
    alternates: staticAlternates(`/gta/${type}/${slug}`),
    image: entity.cover_url,
  });
}

export default async function EntityPage({
  params,
}: {
  params: Promise<{ locale: string; type: string; slug: string }>;
}) {
  const { locale, type, slug } = await params;
  if (!isLocale(locale) || !VALID_TYPES.has(type)) notFound();
  setRequestLocale(locale);

  const entity = await getEntity(locale, type, slug);
  if (!entity) notFound();

  const [articles, games, t, tn, tg] = await Promise.all([
    getEntityArticles(entity.id, locale, 18),
    getGames(),
    getTranslations({ locale, namespace: 'article' }),
    getTranslations({ locale, namespace: 'nav' }),
    getTranslations({ locale, namespace: 'games' }),
  ]);

  const game = games.find(g => g.key === entity.game_key);

  const breadcrumbs = [
    { name: tn('home'), href: `/${locale}` },
    ...(game ? [{ name: game.short_name, href: `/${locale}/games/${game.slug}` }] : []),
    { name: entity.name },
  ];

  return (
    <>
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

        <header className="mb-8 pb-6 border-b-2 border-ink max-w-measure">
          {game && (
            <Link href={`/${locale}/games/${game.slug}`} className="kicker hover:underline">
              {game.short_name}
            </Link>
          )}
          <h1 className="text-step-5 mt-1">{entity.name}</h1>
          {entity.summary && <p className="text-step-2 text-ink-2 leading-snug mt-3">{entity.summary}</p>}
        </header>

        {entity.body_html && (
          <div className="prose mb-12" dangerouslySetInnerHTML={{ __html: entity.body_html }} />
        )}

        {articles.length === 0 ? (
          <EmptyState title={tg('noArticles')} body={tg('noArticlesBody')} />
        ) : (
          <Section title={t('related')}>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-9">
              {articles.map(a => (
                <StoryCard
                  key={a.id}
                  article={a}
                  locale={locale}
                  gameName={games.find(g => g.key === a.game_key)?.short_name}
                />
              ))}
            </div>
          </Section>
        )}

        <AdSlot placement="article-end" />
      </div>
    </>
  );
}
