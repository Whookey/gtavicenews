export const revalidate = 300;

import { Suspense } from 'react';
import { getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { routing } from '@/i18n/routing';
import { buildWebsiteSchema, buildOrganizationSchema, SITE_URL } from '@/lib/seo';
import Hero from '@/components/home/Hero';
import BreakingTicker from '@/components/home/BreakingTicker';
import CommunityHub from '@/components/home/CommunityHub';
import HomepageContent from '@/components/home/HomepageContent';
import PulseSection from '@/components/home/PulseSection';
import type { Locale } from '@/types';

interface HomePageProps {
  params: Promise<{ locale: string }>;
}

export async function generateStaticParams() {
  return routing.locales.map(locale => ({ locale }));
}

export async function generateMetadata({ params }: HomePageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'site' });
  return {
    title: t('name'),
    description: t('description'),
    metadataBase: new URL(SITE_URL),
    alternates: {
      canonical: `${SITE_URL}/${locale}`,
      languages: Object.fromEntries(routing.locales.map(l => [l, `${SITE_URL}/${l}`])),
    },
    openGraph: {
      title: `${t('name')} — ${t('tagline')}`,
      description: t('description'),
      url: `${SITE_URL}/${locale}`,
      locale,
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: `${t('name')} — ${t('tagline')}`,
      description: t('description'),
    },
  };
}

export default async function HomePage({ params }: HomePageProps) {
  const { locale } = await params;
  if (!routing.locales.includes(locale as Locale)) notFound();
  const loc = locale as Locale;

  const jsonLd = buildWebsiteSchema(loc);
  const orgSchema = buildOrganizationSchema();

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(orgSchema) }} />

      <Hero locale={loc} />

      <Suspense fallback={null}>
        <BreakingTicker locale={loc} />
      </Suspense>

      <Suspense fallback={<ContentSkeleton />}>
        <HomepageContent locale={loc} />
      </Suspense>

      <Suspense fallback={null}>
        <PulseSection locale={loc} />
      </Suspense>

      <Suspense fallback={<CommunitySkeleton />}>
        <CommunityHub locale={loc} />
      </Suspense>
    </>
  );
}

function ContentSkeleton() {
  return (
    <section className="py-12 sm:py-16 border-t border-white/6">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="skeleton rounded-2xl h-[340px] mb-8" />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="skeleton rounded-2xl h-64" />
          <div className="skeleton rounded-2xl h-64" />
        </div>
      </div>
    </section>
  );
}

function CommunitySkeleton() {
  return (
    <section className="py-12 sm:py-16 border-t border-white/6">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="skeleton h-8 w-48 rounded-lg mb-8" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-3">
            {[...Array(4)].map((_, i) => <div key={i} className="skeleton h-16 rounded-xl" />)}
          </div>
          <div className="space-y-4">
            <div className="skeleton h-48 rounded-xl" />
            <div className="skeleton h-32 rounded-xl" />
          </div>
        </div>
      </div>
    </section>
  );
}
