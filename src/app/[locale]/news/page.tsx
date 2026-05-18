export const dynamic = 'force-dynamic';

import { getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { routing } from '@/i18n/routing';
import { getArticlesByLocale } from '@/lib/content';
import { SITE_URL } from '@/lib/seo';
import { newsPath } from '@/lib/paths';
import ArticleGrid from '@/components/article/ArticleGrid';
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
      <div className="relative overflow-hidden mb-12">
        <div className="absolute inset-0 opacity-20" style={{ background: 'radial-gradient(ellipse at 50% 0%, rgba(255,125,102,0.4) 0%, transparent 70%)' }} aria-hidden />
        <div className="absolute inset-0 grid-bg opacity-15 pointer-events-none" aria-hidden />
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 py-12 sm:py-16 text-center">
          <p className="font-mono text-xs tracking-[0.35em] uppercase text-neon-pink mb-3">GTAViceNews</p>
          <h1 className="font-display text-4xl sm:text-5xl md:text-7xl tracking-wide neon-text-yellow mb-3">
            {t('nav.news')}
          </h1>
          <p className="text-ink-muted max-w-xl mx-auto text-sm sm:text-base">{t('site.description')}</p>
          <p className="font-mono text-xs text-ink-dim mt-3 tracking-widest">{articleCountLabel}</p>
        </div>
      </div>
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <ArticleGrid articles={articles} locale={loc} />
      </div>
    </div>
  );
}
