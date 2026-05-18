import { defineRouting } from 'next-intl/routing';

export const routing = defineRouting({
  locales: ['tr', 'es', 'de'] as const,
  defaultLocale: 'tr',
  localePrefix: 'always',
  pathnames: {
    '/': '/',
    '/news': {
      tr: '/haberler',
      es: '/noticias',
      de: '/nachrichten',
    },
    '/news/[slug]': {
      tr: '/haberler/[slug]',
      es: '/noticias/[slug]',
      de: '/nachrichten/[slug]',
    },
    '/guides': {
      tr: '/rehber',
      es: '/guia',
      de: '/leitfaden',
    },
    '/guides/[slug]': {
      tr: '/rehber/[slug]',
      es: '/guia/[slug]',
      de: '/leitfaden/[slug]',
    },
  },
});

export type Locale = (typeof routing.locales)[number];
export type Pathname = keyof typeof routing.pathnames;
