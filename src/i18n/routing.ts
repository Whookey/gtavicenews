import { defineRouting } from 'next-intl/routing';
import { LOCALE_CODES, DEFAULT_LOCALE } from '@/config/locales';

/**
 * Routing.
 *
 * Path segments are uniform across languages (`/tr/news/...`, not
 * `/tr/haberler/...`). V1 localised every segment, which meant a per-locale
 * string for every route in four places — routing, the sitemap, the social
 * pipeline, the redirect map — and adding a fifth language was a code change
 * in all of them. Requirement is that a new locale must not be a code change,
 * so the segments stay stable and the localisation lives where it earns its
 * keep: in the slug, which is generated from the translated headline and
 * carries the actual search terms.
 *
 * The old localised paths are 301'd in middleware so nothing indexed is lost.
 */
export const routing = defineRouting({
  locales: LOCALE_CODES,
  defaultLocale: DEFAULT_LOCALE,
  localePrefix: 'always',
  // Detection is handled in middleware so the root redirect and the admin
  // bypass stay in one readable place.
  localeDetection: false,
});

export type Locale = string;
