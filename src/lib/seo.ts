/**
 * SEO plumbing: canonicals, hreflang, structured data.
 *
 * Relative imports for config so this module stays usable from the Netlify
 * function bundle, which does not read Next's tsconfig `paths`.
 */

import type { Metadata } from 'next';
import { SITE_URL, SITE_NAME, PUBLISHER } from '../config/site';
import { LOCALES, DEFAULT_LOCALE, hreflangOf } from '../config/locales';

export { SITE_URL, SITE_NAME };

export function canonical(path: string): string {
  const clean = path.startsWith('/') ? path : `/${path}`;
  return `${SITE_URL}${clean}`.replace(/\/+$/, '') || SITE_URL;
}

/**
 * hreflang for a set of translations.
 *
 * Only languages that actually exist are listed. Advertising a translation
 * that 404s is worse than advertising none: the crawler follows it, finds
 * nothing, and distrusts the whole cluster. `alternates` therefore comes from
 * the database, not from the locale registry (#119, #120).
 */
export function languageAlternates(
  alternates: Record<string, string>,
  pathFor: (locale: string, slug: string) => string,
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const locale of LOCALES) {
    const slug = alternates[locale.code];
    if (slug) out[locale.hreflang] = canonical(pathFor(locale.code, slug));
  }
  // x-default points at the canonical language so an unmatched reader lands
  // on the version that always exists.
  const fallback = alternates[DEFAULT_LOCALE];
  if (fallback) out['x-default'] = canonical(pathFor(DEFAULT_LOCALE, fallback));
  return out;
}

/** hreflang for a static page that exists identically in every language. */
export function staticAlternates(path: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const locale of LOCALES) out[locale.hreflang] = canonical(`/${locale.code}${path}`);
  out['x-default'] = canonical(`/${DEFAULT_LOCALE}${path}`);
  return out;
}

export function baseMetadata(opts: {
  title: string;
  description: string;
  path: string;
  locale: string;
  alternates?: Record<string, string>;
  image?: string | null;
  type?: 'website' | 'article';
  publishedTime?: string;
  modifiedTime?: string;
  noindex?: boolean;
}): Metadata {
  const url = canonical(opts.path);
  // Not an SVG: no social platform renders one in a link preview, so the
  // previous default made every non-article share appear as a bare link.
  const image = opts.image ?? `${SITE_URL}/og-image`;

  return {
    title: opts.title,
    description: opts.description,
    metadataBase: new URL(SITE_URL),
    alternates: {
      canonical: url,
      languages: opts.alternates,
      types: { 'application/rss+xml': `${SITE_URL}/${opts.locale}/feed.xml` },
    },
    robots: opts.noindex
      ? { index: false, follow: true }
      : {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            // Discover and News both need a large image preview to be
            // eligible for the card treatments that drive their traffic.
            'max-image-preview': 'large',
            'max-snippet': -1,
            'max-video-preview': -1,
          },
        },
    openGraph: {
      type: opts.type ?? 'website',
      siteName: SITE_NAME,
      title: opts.title,
      description: opts.description,
      url,
      locale: hreflangOf(opts.locale).replace('-', '_'),
      images: [{ url: image, width: 1200, height: 630 }],
      ...(opts.publishedTime ? { publishedTime: opts.publishedTime } : {}),
      ...(opts.modifiedTime ? { modifiedTime: opts.modifiedTime } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title: opts.title,
      description: opts.description,
      images: [image],
    },
  };
}

// ─── Structured data ───────────────────────────────────────────────────────

function publisherNode() {
  return {
    '@type': 'Organization',
    '@id': `${SITE_URL}/#organization`,
    name: PUBLISHER.name,
    url: SITE_URL,
    logo: { '@type': 'ImageObject', url: PUBLISHER.logo, width: 512, height: 512 },
    sameAs: [...PUBLISHER.sameAs],
  };
}

/**
 * Article schema.
 *
 * NewsArticle only for genuinely time-bound reporting; evergreen guides are
 * plain Article. Marking a how-to guide as NewsArticle to chase Google News
 * eligibility misrepresents the content and is exactly the kind of thing a
 * manual review penalises (#20, #57).
 *
 * The author is the publication, not a fabricated person. There is no human
 * reporter to name, and inventing one to satisfy an E-E-A-T checklist is a lie
 * that the schema would then make machine-readable (#58, #128).
 */
export function articleSchema(opts: {
  title: string;
  description: string;
  image?: string | null;
  url: string;
  datePublished: string;
  dateModified: string;
  locale: string;
  contentType: string;
  wordCount?: number;
  sources?: Array<{ url: string; publisher?: string | null }>;
}): Record<string, unknown> {
  const isNews = ['news', 'breaking', 'update'].includes(opts.contentType);

  return {
    '@context': 'https://schema.org',
    '@type': isNews ? 'NewsArticle' : 'Article',
    headline: opts.title.slice(0, 110),
    description: opts.description,
    ...(opts.image ? { image: [opts.image] } : {}),
    datePublished: opts.datePublished,
    dateModified: opts.dateModified,
    inLanguage: hreflangOf(opts.locale),
    author: { '@type': 'Organization', name: PUBLISHER.byline, url: SITE_URL },
    publisher: publisherNode(),
    mainEntityOfPage: { '@type': 'WebPage', '@id': opts.url },
    isAccessibleForFree: true,
    ...(opts.wordCount ? { wordCount: opts.wordCount } : {}),
    // Citations are real retrieved URLs, so they can be declared.
    ...(opts.sources?.length
      ? { citation: opts.sources.slice(0, 8).map(s => ({ '@type': 'CreativeWork', url: s.url, ...(s.publisher ? { publisher: { '@type': 'Organization', name: s.publisher } } : {}) })) }
      : {}),
  };
}

export function breadcrumbSchema(items: Array<{ name: string; url: string }>): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

/**
 * FAQ schema, emitted only when the article genuinely carries a FAQ.
 *
 * Bolting a fabricated three-question FAQ onto every article to farm rich
 * results is a well-known spam pattern, and Google has already restricted FAQ
 * rich results largely because of it. The writer is instructed to return an
 * empty array when a story raises no separate questions, and this returns null
 * for that case rather than inventing filler.
 */
export function faqSchema(items: Array<{ q: string; a: string }> | null | undefined): Record<string, unknown> | null {
  if (!items || items.length < 2) return null;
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

export function websiteSchema(locale: string): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${SITE_URL}/#website`,
    name: SITE_NAME,
    url: SITE_URL,
    inLanguage: hreflangOf(locale),
    publisher: publisherNode(),
    potentialAction: {
      '@type': 'SearchAction',
      target: { '@type': 'EntryPoint', urlTemplate: `${SITE_URL}/${locale}/search?q={search_term_string}` },
      'query-input': 'required name=search_term_string',
    },
  };
}

export function organizationSchema(): Record<string, unknown> {
  return { '@context': 'https://schema.org', ...publisherNode() };
}

export function videoGameSchema(game: {
  name: string; slug: string; releaseDate: string | null; platforms: string[];
}): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'VideoGame',
    name: game.name,
    url: canonical(`/${DEFAULT_LOCALE}/games/${game.slug}`),
    ...(game.releaseDate ? { datePublished: game.releaseDate } : {}),
    ...(game.platforms.length ? { gamePlatform: game.platforms } : {}),
    publisher: { '@type': 'Organization', name: 'Rockstar Games' },
  };
}

/** Serialise safely for a <script> tag: `</script>` inside a string breaks out. */
export function jsonLd(data: Record<string, unknown>): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}
