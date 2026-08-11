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
  const t = await getTranslations({ locale, namespace: 'pages.about' });
  return {
    title: t('title'),
    description: t('intro').slice(0, 160),
    alternates: {
      canonical: `${SITE_URL}/${locale}/about`,
      languages: Object.fromEntries(routing.locales.map(l => [l, `${SITE_URL}/${l}/about`])),
    },
    robots: { index: true, follow: true },
  };
}

export default async function AboutPage({ params }: PageProps) {
  const { locale } = await params;
  if (!routing.locales.includes(locale as Locale)) notFound();

  const t = await getTranslations({ locale, namespace: 'pages.about' });
  const tSite = await getTranslations({ locale, namespace: 'site' });

  const sections = [
    { title: t('missionTitle'), text: t('missionText') },
    { title: t('coverageTitle'), text: t('coverageText'), bullets: t.raw('coverageBullets') as string[] },
    { title: t('howTitle'), text: t('howText') },
    { title: t('aiTitle'), text: t('aiText') },
    { title: t('communityTitle'), text: t('communityText') },
    { title: t('independenceTitle'), text: t('independenceText') },
    { title: t('contactTitle'), text: t('contactText') },
  ];

  const homeLabel = locale === 'tr' ? 'Ana Sayfa' : locale === 'es' ? 'Inicio' : locale === 'de' ? 'Startseite' : 'Home';

  return (
    <>
      {/* Publisher identity in structured form. The AdSense and Search
          crawlers both look for a real, named publisher behind a news site;
          leaving this implicit is part of what reads as "low value". */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'AboutPage',
            name: t('title'),
            description: t('intro'),
            url: `${SITE_URL}/${locale}/about`,
            mainEntity: {
              '@type': 'NewsMediaOrganization',
              name: 'GTAViceNews',
              url: SITE_URL,
              description: t('intro'),
              logo: { '@type': 'ImageObject', url: `${SITE_URL}/icon-512.png` },
              ethicsPolicy: `${SITE_URL}/${locale}/editorial-policy`,
              diversityPolicy: `${SITE_URL}/${locale}/editorial-policy`,
              correctionsPolicy: `${SITE_URL}/${locale}/editorial-policy`,
            },
          }),
        }}
      />
      <LegalPage
        title={t('title')}
        intro={t('intro')}
        sections={sections}
        lastUpdated={`${t('lastUpdated')}: ${LAST_UPDATED}`}
        siteName={tSite('name')}
        backHref={`/${locale}`}
        backLabel={homeLabel}
      />
    </>
  );
}
