import type { Locale } from '../i18n/config';
import { hreflangMap, locales } from '../i18n/config';

export const SITE_URL = 'https://gtavicenews.com';
export const SITE_NAME = 'GTAViceNews';
export const DEFAULT_OG_IMAGE = '/og/default.svg';
export const GA_MEASUREMENT_ID = 'GA_MEASUREMENT_ID';

export interface SeoProps {
  title: string;
  description: string;
  locale: Locale;
  pathname: string;
  ogImage?: string;
  ogType?: 'website' | 'article';
  publishedTime?: string;
  modifiedTime?: string;
  author?: string;
  // For hreflang generation, provide the equivalent path per locale (without locale prefix).
  alternates?: Partial<Record<Locale, string>>;
  noindex?: boolean;
  keywords?: string[];
}

export function buildCanonical(pathname: string): string {
  const clean = pathname.startsWith('/') ? pathname : `/${pathname}`;
  return `${SITE_URL}${clean}`.replace(/\/$/, '') || SITE_URL;
}

export function buildHreflang(
  alternates: Partial<Record<Locale, string>> | undefined,
  fallbackPathname: string
): Array<{ hreflang: string; href: string }> {
  if (!alternates) return [];
  const items: Array<{ hreflang: string; href: string }> = [];
  for (const locale of locales) {
    const path = alternates[locale];
    if (path) {
      items.push({ hreflang: hreflangMap[locale], href: `${SITE_URL}${path}` });
    }
  }
  items.push({ hreflang: 'x-default', href: `${SITE_URL}${fallbackPathname}` });
  return items;
}

export function buildArticleSchema(opts: {
  title: string;
  description: string;
  image: string;
  url: string;
  datePublished: string;
  dateModified: string;
  author: string;
  locale: Locale;
}): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline: opts.title,
    description: opts.description,
    image: [opts.image],
    datePublished: opts.datePublished,
    dateModified: opts.dateModified,
    inLanguage: hreflangMap[opts.locale],
    author: { '@type': 'Organization', name: opts.author },
    publisher: {
      '@type': 'Organization',
      name: SITE_NAME,
      logo: {
        '@type': 'ImageObject',
        url: `${SITE_URL}/logo.svg`,
      },
    },
    mainEntityOfPage: { '@type': 'WebPage', '@id': opts.url },
  };
}

export function buildBreadcrumbSchema(
  items: Array<{ name: string; url: string }>
): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

export function buildWebsiteSchema(locale: Locale): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_NAME,
    url: SITE_URL,
    inLanguage: hreflangMap[locale],
    potentialAction: {
      '@type': 'SearchAction',
      target: `${SITE_URL}/${locale}/?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  };
}
