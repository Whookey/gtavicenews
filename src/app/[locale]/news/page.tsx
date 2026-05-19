export const dynamic = 'force-dynamic';

import { getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { routing } from '@/i18n/routing';
import { getArticlesByLocale } from '@/lib/content';
import { SITE_URL } from '@/lib/seo';
import { newsPath } from '@/lib/paths';
import ArticleGrid from '@/components/article/ArticleGrid';
import MiamiPageBanner from '@/components/ui/MiamiPageBanner';
import type { Locale } from '@/types';

interface NewsPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateStaticParams() {
  return routing.locales.map(locale => ({ locale }));
}

export async function generateMetadata({ params }: NewsPageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale });
  const np = newsPath(locale as Locale);
  return {
    title: t('nav.news'),
    description: t('site.description'),
    alternates: {
      canonical: `${SITE_URL}/${locale}/${np}`,
      languages: Object.fromEntries(
        routing.locales.map(l => [l, `${SITE_URL}/${l}/${newsPath(l as Locale)}`])
      ),
    },
  };
}

export default async function NewsPage({ params }: NewsPageProps) {
  const { locale } = await params;
  if (!routing.locales.includes(locale as Locale)) notFound();

  const loc = locale as Locale;
  const [t, articles] = await Promise.all([
    getTranslations({ locale: loc }),
    getArticlesByLocale('news', loc),
  ]);

  const articleCountLabel =
    locale === 'tr' ? `${articles.length} haber`
    : locale === 'es' ? `${articles.length} artículos`
    : locale === 'de' ? `${articles.length} Artikel`
    : `${articles.length} articles`;

  return (
    <div className="pt-20 pb-20">
      <MiamiPageBanner
        eyebrow="GTAViceNews"
        title={t('nav.news')}
        subtitle={t('site.description')}
        meta={articleCountLabel}
        accent="#ff7d66"
        accent2="#ffd37a"
      />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 mt-10">
        <ArticleGrid articles={articles} locale={loc} />
      </div>
    </div>
  );
}
