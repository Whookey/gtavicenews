export const dynamic = 'force-dynamic';

import { getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { routing } from '@/i18n/routing';
import { getFeaturedArticle, getArticlesByLocale } from '@/lib/content';
import { buildWebsiteSchema, SITE_URL } from '@/lib/seo';
import Hero from '@/components/home/Hero';
import FeaturedSection from '@/components/home/FeaturedSection';
import LatestNews from '@/components/home/LatestNews';
import TrendingGuides from '@/components/home/TrendingGuides';
import CategoryGrid from '@/components/home/CategoryGrid';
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
    alternates: {
      canonical: `${SITE_URL}/${locale}`,
      languages: Object.fromEntries(routing.locales.map(l => [l, `${SITE_URL}/${l}`])),
    },
    openGraph: {
      title: `${t('name')} — ${t('tagline')}`,
      description: t('description'),
      url: `${SITE_URL}/${locale}`,
      locale,
    },
  };
}

export default async function HomePage({ params }: HomePageProps) {
  const { locale } = await params;
  if (!routing.locales.includes(locale as Locale)) notFound();

  const loc = locale as Locale;

  const [featured, latestNews, guides] = await Promise.all([
    getFeaturedArticle(loc),
    getArticlesByLocale('news', loc).then(a => a.slice(0, 4)),
    getArticlesByLocale('guides', loc).then(a => a.slice(0, 3)),
  ]);

  const jsonLd = buildWebsiteSchema(loc);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Hero locale={loc} />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16">
        {featured && <FeaturedSection article={featured} locale={loc} />}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10 mb-16">
          <div className="lg:col-span-2">
            <LatestNews articles={latestNews} locale={loc} />
          </div>
          <div className="lg:col-span-1">
            <TrendingGuides guides={guides} locale={loc} />
          </div>
        </div>

        <CategoryGrid locale={loc} />
      </div>
    </>
  );
}
