import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { isLocale } from '@/config/locales';
import { searchArticles, getGames } from '@/lib/db/queries';
import { baseMetadata, staticAlternates } from '@/lib/seo';
import { StoryCard, Breadcrumbs, EmptyState } from '@/components/ui/primitives';
import SearchForm from '@/components/search/SearchForm';

/**
 * Search results.
 *
 * `noindex` on purpose. Search result pages are the textbook case of thin,
 * infinitely-generated content: every distinct query string is a new URL with
 * no unique value, and letting a crawler in creates thousands of them. The
 * search box is for readers; the sitemap is for crawlers.
 */
export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'search' });
  return {
    ...baseMetadata({
      title: t('title'),
      description: t('promptBody'),
      path: `/${locale}/search`,
      locale,
      alternates: staticAlternates('/search'),
      noindex: true,
    }),
  };
}

export default async function SearchPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string }>;
}) {
  const [{ locale }, { q }] = await Promise.all([params, searchParams]);
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);

  const query = (q ?? '').trim();

  const [t, tn, games] = await Promise.all([
    getTranslations({ locale, namespace: 'search' }),
    getTranslations({ locale, namespace: 'nav' }),
    getGames(),
  ]);

  const results = query.length >= 2 ? await searchArticles(locale, query, 30) : [];

  return (
    <div className="container-page py-6 sm:py-8">
      <Breadcrumbs items={[{ name: tn('home'), href: `/${locale}` }, { name: t('title') }]} />

      <h1 className="text-step-4 mb-5">{t('title')}</h1>

      <SearchForm
        locale={locale}
        initialQuery={query}
        labels={{ placeholder: t('placeholder'), submit: t('submit') }}
      />

      <div className="mt-8">
        {query.length < 2 ? (
          <EmptyState title={t('prompt')} body={t('promptBody')} />
        ) : results.length === 0 ? (
          <EmptyState title={t('empty')} body={t('emptyBody')} />
        ) : (
          <>
            <p className="meta mb-6">
              {t('resultsFor', { query })} · {t('count', { count: results.length })}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-9">
              {results.map(a => (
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
      </div>
    </div>
  );
}
