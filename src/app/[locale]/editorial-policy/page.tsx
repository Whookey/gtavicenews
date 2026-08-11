import { getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { routing } from '@/i18n/routing';
import { SITE_URL } from '@/lib/seo';
import LegalPage from '@/components/layout/LegalPage';
import type { Locale } from '@/types';

interface PageProps {
  params: Promise<{ locale: string }>;
}

const LAST_UPDATED = '2026-08-11';

export async function generateStaticParams() {
  return routing.locales.map(locale => ({ locale }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'pages.editorial' });
  return {
    title: t('title'),
    description: t('intro').slice(0, 160),
    alternates: {
      canonical: `${SITE_URL}/${locale}/editorial-policy`,
      languages: Object.fromEntries(routing.locales.map(l => [l, `${SITE_URL}/${l}/editorial-policy`])),
    },
    robots: { index: true, follow: true },
  };
}

export default async function EditorialPolicyPage({ params }: PageProps) {
  const { locale } = await params;
  if (!routing.locales.includes(locale as Locale)) notFound();

  const t = await getTranslations({ locale, namespace: 'pages.editorial' });
  const tSite = await getTranslations({ locale, namespace: 'site' });

  const sections = [
    { title: t('sourcingTitle'), text: t('sourcingText') },
    { title: t('labelsTitle'), text: t('labelsText'), bullets: t.raw('labelsBullets') as string[] },
    { title: t('aiTitle'), text: t('aiText') },
    { title: t('imagesTitle'), text: t('imagesText') },
    { title: t('correctionsTitle'), text: t('correctionsText') },
    { title: t('adsTitle'), text: t('adsText') },
    { title: t('moderationTitle'), text: t('moderationText') },
    { title: t('contactTitle'), text: t('contactText') },
  ];

  const homeLabel = locale === 'tr' ? 'Ana Sayfa' : locale === 'es' ? 'Inicio' : locale === 'de' ? 'Startseite' : 'Home';

  return (
    <LegalPage
      title={t('title')}
      intro={t('intro')}
      sections={sections}
      lastUpdated={`${t('lastUpdated')}: ${LAST_UPDATED}`}
      siteName={tSite('name')}
      backHref={`/${locale}`}
      backLabel={homeLabel}
    />
  );
}
