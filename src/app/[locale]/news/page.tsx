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
  searchParams: Promise<{ tag?: string }>;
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

export default async function NewsPage({ params, searchParams }: NewsPageProps) {
  const { locale } = await params;
  const { tag } = await searchParams;
  if (!routing.locales.includes(locale as Locale)) notFound();

  const loc = locale as Locale;
  const [t, allArticles] = await Promise.all([
    getTranslations({ locale: loc }),
    getArticlesByLocale('news', loc),
  ]);

  const cleanTag = tag?.trim().toLowerCase();
  const articles = cleanTag
    ? allArticles.filter(a => a.frontmatter.tags?.some(tg => tg.trim().toLowerCase() === cleanTag))
    : allArticles;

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
        {cleanTag && (
          <div className="flex items-center gap-2 mb-6 text-sm">
            <span className="text-ink-muted">
              {locale === 'tr' ? 'Filtre:' : locale === 'es' ? 'Filtro:' : locale === 'de' ? 'Filter:' : 'Filtered by:'}
            </span>
            <span className="px-2.5 py-1 rounded-full bg-neon-cyan/10 border border-neon-cyan/30 text-neon-cyan font-mono text-xs">
              #{cleanTag}
            </span>
            <a href={`/${loc}/${newsPath(loc)}`} className="text-xs text-ink-muted hover:text-neon-yellow transition-colors">
              {locale === 'tr' ? 'Temizle ✕' : locale === 'es' ? 'Limpiar ✕' : locale === 'de' ? 'Entfernen ✕' : 'Clear ✕'}
            </a>
          </div>
        )}
        <ArticleGrid articles={articles} locale={loc} />
      </div>
    </div>
  );
}
