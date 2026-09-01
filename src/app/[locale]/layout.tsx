import { NextIntlClientProvider } from 'next-intl';
import { getMessages, getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { isLocale, LOCALE_CODES } from '@/config/locales';
import { SITE_NAME } from '@/config/site';
import { getGames } from '@/lib/db/queries';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import ThirdParty from '@/components/common/ThirdParty';

export function generateStaticParams() {
  return LOCALE_CODES.map(locale => ({ locale }));
}

/**
 * Feed autodiscovery.
 *
 * The RSS feed has existed since the rebuild and nothing pointed at it. A
 * feed nobody can find is a feed nobody reads: reader apps, aggregators and
 * Google's own tooling all look for this <link>, not for a guessed path. One
 * tag per locale, because the German feed is a different feed.
 */
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return {
    alternates: {
      types: {
        'application/rss+xml': [
          { url: `/${locale}/feed.xml`, title: `${SITE_NAME} — ${locale.toUpperCase()}` },
        ],
      },
    },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  // Lets everything below render statically where it can, instead of opting
  // the whole subtree into dynamic rendering the moment it reads a message.
  setRequestLocale(locale);

  const [messages, t, games] = await Promise.all([
    getMessages(),
    getTranslations({ locale, namespace: 'nav' }),
    getGames(),
  ]);

  const tf = await getTranslations({ locale, namespace: 'footer' });

  /**
   * The nav is short by design.
   *
   * Two game hubs get a top-level slot — the one the site is built around and
   * the one with a permanent audience — and everything else lives behind
   * "Games". A navigation listing thirteen GTA titles is a sitemap, not a
   * masthead, and it pushes the journalism off the first screen on mobile.
   */
  const nav = [
    { label: t('news'), href: `/${locale}/news` },
    { label: t('gta6'), href: `/${locale}/games/gta-6` },
    { label: t('online'), href: `/${locale}/games/gta-online` },
    { label: t('games'), href: `/${locale}/games` },
    { label: t('guides'), href: `/${locale}/guides` },
  ];

  return (
    <NextIntlClientProvider messages={messages} locale={locale}>
      <Header
        locale={locale}
        nav={nav}
        labels={{
          search: t('search'),
          menu: t('menu'),
          close: t('close'),
          theme: t('theme'),
          language: t('language'),
        }}
      />
      <main id="main" className="flex-1">
        {children}
      </main>
      <Footer
        locale={locale}
        games={games}
        labels={{
          sections: tf('sections'),
          games: t('games'),
          about: tf('about'),
          aboutUs: tf('aboutUs'),
          editorialPolicy: tf('editorialPolicy'),
          contact: tf('contact'),
          privacy: tf('privacy'),
          terms: tf('terms'),
          corrections: tf('corrections'),
          news: t('news'),
          guides: t('guides'),
          search: t('search'),
          disclosure: tf('disclosure'),
          rights: tf('rights'),
        }}
      />
      <ThirdParty />
    </NextIntlClientProvider>
  );
}
