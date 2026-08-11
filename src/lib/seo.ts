// Relative, not "@/": this module is reachable from the Netlify background
// function bundle (see the note in src/lib/social/x-post.ts).
import type { Locale } from '../types';

export const SITE_URL = 'https://gtavicenews.com';
export const SITE_NAME = 'GTAViceNews';
export const DEFAULT_OG_IMAGE = '/og/default.svg';

const LOCALES: Locale[] = ['en', 'tr', 'es', 'de'];

const HREFLANG_MAP: Record<Locale, string> = {
  en: 'en-US',
  tr: 'tr-TR',
  es: 'es-ES',
  de: 'de-DE',
};

export function buildCanonical(pathname: string): string {
  const clean = pathname.startsWith('/') ? pathname : `/${pathname}`;
  return `${SITE_URL}${clean}`.replace(/\/$/, '') || SITE_URL;
}

export function buildHreflang(
  alternates: Partial<Record<Locale, string>> | undefined,
  fallbackPathname: string,
): Array<{ hreflang: string; href: string }> {
  if (!alternates) return [];
  const items: Array<{ hreflang: string; href: string }> = [];
  for (const locale of LOCALES) {
    const p = alternates[locale];
    if (p) items.push({ hreflang: HREFLANG_MAP[locale], href: `${SITE_URL}${p}` });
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
    inLanguage: HREFLANG_MAP[opts.locale],
    author: { '@type': 'Person', name: opts.author, url: SITE_URL },
    publisher: {
      '@type': 'Organization',
      name: SITE_NAME,
      logo: { '@type': 'ImageObject', url: `${SITE_URL}/favicon.svg`, width: 512, height: 512 },
    },
    mainEntityOfPage: { '@type': 'WebPage', '@id': opts.url },
    isAccessibleForFree: true,
  };
}

export function buildBreadcrumbSchema(
  items: Array<{ name: string; url: string }>,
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
    inLanguage: HREFLANG_MAP[locale],
  };
}

export function buildOrganizationSchema(): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: SITE_NAME,
    url: SITE_URL,
    logo: {
      '@type': 'ImageObject',
      url: `${SITE_URL}/favicon.svg`,
      width: 512,
      height: 512,
    },
    description:
      'The premier independent GTA VI fan community. Breaking news, deep theories, trailer analysis, and the most passionate GTA community on the web.',
    sameAs: [
      'https://reddit.com/r/gtavicenews',
      'https://twitter.com/gtavicenews',
    ],
  };
}

export function buildForumSchema(opts: {
  name: string;
  url: string;
  description?: string;
}): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'DiscussionForumPosting',
    name: opts.name,
    url: opts.url,
    description: opts.description,
  };
}

export function buildPersonSchema(opts: {
  name: string;
  url: string;
  image?: string;
  description?: string;
}): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: opts.name,
    url: opts.url,
    image: opts.image,
    description: opts.description,
  };
}

export function buildFAQSchema(items: Array<{ q: string; a: string }>): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map(({ q, a }) => ({
      '@type': 'Question',
      name: q,
      acceptedAnswer: { '@type': 'Answer', text: a },
    })),
  };
}
