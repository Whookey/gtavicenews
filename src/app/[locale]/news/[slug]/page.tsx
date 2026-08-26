export const dynamic = 'force-dynamic';

import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import type { Metadata } from 'next';
import { routing } from '@/i18n/routing';
import { getArticleBySlug, getRelatedArticles } from '@/lib/content';
import { getThreadForArticle } from '@/lib/forum';
import { buildArticleSchema, buildBreadcrumbSchema, SITE_URL, DEFAULT_OG_IMAGE } from '@/lib/seo';
import ArticleContent from '@/components/article/ArticleContent';
import type { Locale } from '@/types';

interface ArticlePageProps {
  params: Promise<{ locale: string; slug: string }>;
}

const NEWS_PATH: Record<string, string> = {
  en: '/en/news', tr: '/tr/haberler', es: '/es/noticias', de: '/de/nachrichten',
};

export async function generateMetadata({ params }: ArticlePageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  const article = await getArticleBySlug('news', locale as Locale, slug);
  if (!article) return {};

  const { frontmatter } = article;
  const path = `${NEWS_PATH[locale] ?? `/${locale}/news`}/${slug}`;
  const url = `${SITE_URL}${path}`;

  return {
    title: frontmatter.title,
    description: frontmatter.description,
    keywords: frontmatter.keywords,
    alternates: {
      canonical: url,
      // Self-referential too: hreflang sets must list every version including
      // this one, otherwise search engines ignore the set.
      languages: {
        ...Object.fromEntries(
          Object.entries(frontmatter.translations).map(([l, s]) => [
            l,
            `${SITE_URL}${NEWS_PATH[l] ?? `/${l}/news`}/${s}`,
          ])
        ),
        ...(frontmatter.translations.en
          ? {
              'x-default': `${SITE_URL}${NEWS_PATH.en}/${frontmatter.translations.en}`,
            }
          : {}),
      },
    },
    openGraph: {
      title: frontmatter.title,
      description: frontmatter.description,
      url,
      type: 'article',
      publishedTime: frontmatter.publishedAt,
      modifiedTime: frontmatter.updatedAt,
      authors: [frontmatter.author],
      images: frontmatter.cover
        ? [{ url: frontmatter.cover, width: 1200, height: 630, alt: frontmatter.coverAlt ?? frontmatter.title }]
        : [DEFAULT_OG_IMAGE],
    },
    twitter: {
      card: 'summary_large_image',
      title: frontmatter.title,
      description: frontmatter.description,
      images: frontmatter.cover ? [frontmatter.cover] : [DEFAULT_OG_IMAGE],
    },
  };
}

export default async function NewsArticlePage({ params }: ArticlePageProps) {
  const { locale, slug } = await params;
  if (!routing.locales.includes(locale as Locale)) notFound();

  const loc = locale as Locale;

  const [article, t] = await Promise.all([
    getArticleBySlug('news', loc, slug),
    getTranslations({ locale: loc }),
  ]);

  if (!article) notFound();

  // Makale sonundaki forum bandi: ziyaretciyi ikinci sayfaya goturmek,
  // ayni sayfada daha yuksek RPM aramaktan kolay ve dogrudan iki kat gosterim.
  const [related, discussion] = await Promise.all([
    getRelatedArticles('news', loc, slug, 3),
    getThreadForArticle(article.id),
  ]);
  const pathname = `${NEWS_PATH[locale] ?? `/${locale}/news`}/${slug}`;

  const articleSchema = buildArticleSchema({
    title: article.frontmatter.title,
    description: article.frontmatter.description,
    image: article.frontmatter.cover ?? `${SITE_URL}${DEFAULT_OG_IMAGE}`,
    url: `${SITE_URL}${pathname}`,
    datePublished: article.frontmatter.publishedAt,
    dateModified: article.frontmatter.updatedAt ?? article.frontmatter.publishedAt,
    author: article.frontmatter.author,
    locale: loc,
  });

  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: t('site.name'), url: `${SITE_URL}/${loc}` },
    { name: t('nav.news'), url: `${SITE_URL}${NEWS_PATH[loc]}` },
    { name: article.frontmatter.title, url: `${SITE_URL}${pathname}` },
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <ArticleContent
        article={article}
        related={related}
        locale={loc}
        pathname={pathname}
        discussion={discussion}
      />
    </>
  );
}
