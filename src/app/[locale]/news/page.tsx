export const dynamic = 'force-dynamic';

import { getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { routing } from '@/i18n/routing';
import { getArticlesByLocale } from '@/lib/content';
import { SITE_URL } from '@/lib/seo';
import ArticleGrid from '@/components/article/ArticleGrid';
import type { Locale } from '@/types';

interface NewsPageProps {
  params: Promise<{ locale: string }>;
}

const NEWS_PATH: Record<string, string> = {
  tr: '/tr/haberler', es: '/es/noticias', de: '/de/nachrichten',
};

export async function generateStaticParams() {
  return routing.locales.map(locale => ({ locale }));
}

export async function generateMetadata({ params }: NewsPageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale });
  return {
    title: t('nav.news'),
    description: t('site.description'),
    alternates: {
      canonical: `${SITE_URL}${NEWS_PATH[locale] ?? `/${locale}/news`}`,
      languages: Object.fromEntries(
        routing.locales.map(l => [l, `${SITE_URL}${NEWS_PATH[l] ?? `/${l}/news`}`])
      ),
    },
    openGraph: {
      title: `${t('nav.news')} | ${t('site.name')}`,
      description: t('site.description'),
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

  return (
    <div className="pt-24 pb-20">
      {/* Page hero */}
      <div className="relative overflow-hidden mb-16">
        <div
          className="absolute inset-0 opacity-20"
          style={{ background: 'radial-gradient(ellipse at 50% 0%, rgba(255,125,102,0.4) 0%, transparent 70%)' }}
          aria-hidden
        />
        <div className="absolute inset-0 grid-bg opacity-15 pointer-events-none" aria-hidden />
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 py-16 text-center">
          <p className="font-mono text-xs tracking-[0.35em] uppercase text-neon-pink mb-4">
            GTAViceNews
          </p>
          <h1 className="font-display text-5xl sm:text-6xl md:text-7xl tracking-wide neon-text-yellow mb-4">
            {t('nav.news')}
          </h1>
          <p className="text-ink-muted max-w-xl mx-auto">{t('site.description')}</p>
          <p className="font-mono text-xs text-ink-dim mt-3 tracking-widest">
            {articles.length} {locale === 'tr' ? 'haber' : locale === 'es' ? 'artículos' : 'Artikel'}
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <ArticleGrid articles={articles} locale={loc} />
      </div>
    </div>
  );
}
