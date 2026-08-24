export const dynamic = 'force-dynamic';

import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import type { Metadata } from 'next';
import { routing } from '@/i18n/routing';
import { getArticleBySlug, getRelatedArticles } from '@/lib/content';
import { buildArticleSchema, buildBreadcrumbSchema, SITE_URL, DEFAULT_OG_IMAGE } from '@/lib/seo';
import ArticleContent from '@/components/article/ArticleContent';
import type { Locale } from '@/types';

interface GuidePageProps {
  params: Promise<{ locale: string; slug: string }>;
}

const GUIDES_PATH: Record<string, string> = {
  en: '/en/guides', tr: '/tr/rehber', es: '/es/guia', de: '/de/leitfaden',
};

export async function generateMetadata({ params }: GuidePageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  const article = await getArticleBySlug('guides', locale as Locale, slug);
  if (!article) return {};

  const { frontmatter } = article;
  const path = `${GUIDES_PATH[locale] ?? `/${locale}/guides`}/${slug}`;
  const url = `${SITE_URL}${path}`;

  return {
    title: frontmatter.title,
    description: frontmatter.description,
    alternates: {
      canonical: url,
      // Self-referential too: hreflang sets must list every version including
      // this one, otherwise search engines ignore the set.
      languages: {
        ...Object.fromEntries(
          Object.entries(frontmatter.translations).map(([l, s]) => [
            l,
            `${SITE_URL}${GUIDES_PATH[l] ?? `/${l}/guides`}/${s}`,
          ])
        ),
        ...(frontmatter.translations.en
          ? {
              'x-default': `${SITE_URL}${GUIDES_PATH.en}/${frontmatter.translations.en}`,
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
      authors: [frontmatter.author],
      images: frontmatter.cover
        ? [{ url: frontmatter.cover, width: 1200, height: 630 }]
        : [DEFAULT_OG_IMAGE],
    },
  };
}

export default async function GuideArticlePage({ params }: GuidePageProps) {
  const { locale, slug } = await params;
  if (!routing.locales.includes(locale as Locale)) notFound();

  const loc = locale as Locale;

  const [article, t] = await Promise.all([
    getArticleBySlug('guides', loc, slug),
    getTranslations({ locale: loc }),
  ]);

  if (!article) notFound();

  const related = await getRelatedArticles('guides', loc, slug, 3);
  const pathname = `${GUIDES_PATH[locale] ?? `/${locale}/guides`}/${slug}`;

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
    { name: t('nav.guides'), url: `${SITE_URL}${GUIDES_PATH[loc]}` },
    { name: article.frontmatter.title, url: `${SITE_URL}${pathname}` },
  ]);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
      <ArticleContent article={article} related={related} locale={loc} pathname={pathname} />
    </>
  );
}
