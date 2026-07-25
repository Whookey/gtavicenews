import { NextIntlClientProvider } from 'next-intl';
import { getMessages, getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { routing } from '@/i18n/routing';
import { getCurrentUser } from '@/lib/auth';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import ScrollReveal from '@/components/common/ScrollReveal';
import RouteBackground from '@/components/common/RouteBackground';
import CookieConsent from '@/components/common/CookieConsent';
import type { Locale } from '@/types';
import type { Metadata } from 'next';

interface LocaleLayoutProps {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}

export async function generateStaticParams() {
  return routing.locales.map(locale => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!routing.locales.includes(locale as Locale)) return {};

  const t = await getTranslations({ locale, namespace: 'site' });

  return {
    title: { default: t('name'), template: `%s | ${t('name')}` },
    description: t('description'),
    // No `languages` default here on purpose: every real route sets its own
    // correct per-locale alternates in its page-level generateMetadata (paths
    // differ per locale, e.g. /tr/forum vs /es/foro). A blanket `/${l}` default
    // at this layout level would falsely claim every page's translation is
    // that locale's homepage, which previously happened here — removed.
    alternates: {
      types: {
        'application/rss+xml': `/${locale}/feed.xml`,
      },
    },
    metadataBase: new URL('https://gtavicenews.com'),
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-image-preview': 'large',
        'max-snippet': -1,
        'max-video-preview': -1,
      },
    },
  };
}

export default async function LocaleLayout({ children, params }: LocaleLayoutProps) {
  const { locale } = await params;

  if (!routing.locales.includes(locale as Locale)) {
    notFound();
  }

  const [messages, user] = await Promise.all([
    getMessages(),
    getCurrentUser().catch(() => null),
  ]);

  return (
    <NextIntlClientProvider messages={messages}>
      <RouteBackground />
      <Header locale={locale as Locale} user={user} />
      <main id="main-content" className="flex-1">
        {children}
      </main>
      <Footer locale={locale as Locale} />
      <CookieConsent locale={locale as Locale} />
      <ScrollReveal />
    </NextIntlClientProvider>
  );
}
