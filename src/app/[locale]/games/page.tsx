import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { isLocale } from '@/config/locales';
import { getGames } from '@/lib/db/queries';
import { baseMetadata, staticAlternates } from '@/lib/seo';
import { Breadcrumbs, formatDate } from '@/components/ui/primitives';

export const revalidate = 3600;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'games' });
  return baseMetadata({
    title: t('title'),
    description: t('subtitle'),
    path: `/${locale}/games`,
    locale,
    alternates: staticAlternates('/games'),
  });
}

export default async function GamesIndex({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);

  const [games, t, tn] = await Promise.all([
    getGames(),
    getTranslations({ locale, namespace: 'games' }),
    getTranslations({ locale, namespace: 'nav' }),
  ]);

  return (
    <div className="container-page py-6 sm:py-8">
      <Breadcrumbs items={[{ name: tn('home'), href: `/${locale}` }, { name: t('title') }]} />

      <header className="mb-8 max-w-measure">
        <h1 className="text-step-4 mb-2">{t('title')}</h1>
        <p className="text-ink-2 text-step-1">{t('subtitle')}</p>
      </header>

      <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-1">
        {games.map(game => (
          <li key={game.key}>
            <Link
              href={`/${locale}/games/${game.slug}`}
              className="card-link block py-4 border-b border-border group"
            >
              <h2 className="card-title text-step-1">{game.name}</h2>
              <p className="meta mt-1">
                <span>
                  {game.release_date
                    ? formatDate(game.release_date, locale, { month: 'long' })
                    : t('unannounced')}
                </span>
                {game.platforms.length > 0 && (
                  <span className="meta-dot">{game.platforms.join(', ')}</span>
                )}
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
