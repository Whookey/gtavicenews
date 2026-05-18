import { defineRouting } from 'next-intl/routing';

export const routing = defineRouting({
  locales: ['en', 'tr', 'es', 'de'] as const,
  defaultLocale: 'en',
  localePrefix: 'always',
  pathnames: {
    '/': '/',
    '/news': {
      en: '/news',
      tr: '/haberler',
      es: '/noticias',
      de: '/nachrichten',
    },
    '/news/[slug]': {
      en: '/news/[slug]',
      tr: '/haberler/[slug]',
      es: '/noticias/[slug]',
      de: '/nachrichten/[slug]',
    },
    '/guides': {
      en: '/guides',
      tr: '/rehber',
      es: '/guia',
      de: '/leitfaden',
    },
    '/guides/[slug]': {
      en: '/guides/[slug]',
      tr: '/rehber/[slug]',
      es: '/guia/[slug]',
      de: '/leitfaden/[slug]',
    },
    '/forum': {
      en: '/forum',
      tr: '/forum',
      es: '/foro',
      de: '/forum',
    },
    '/forum/[category]': {
      en: '/forum/[category]',
      tr: '/forum/[category]',
      es: '/foro/[category]',
      de: '/forum/[category]',
    },
    '/forum/[category]/[threadId]': {
      en: '/forum/[category]/[threadId]',
      tr: '/forum/[category]/[threadId]',
      es: '/foro/[category]/[threadId]',
      de: '/forum/[category]/[threadId]',
    },
    '/theories': {
      en: '/theories',
      tr: '/teoriler',
      es: '/teorias',
      de: '/theorien',
    },
    '/theories/[id]': {
      en: '/theories/[id]',
      tr: '/teoriler/[id]',
      es: '/teorias/[id]',
      de: '/theorien/[id]',
    },
    '/profile/[username]': {
      en: '/profile/[username]',
      tr: '/profil/[username]',
      es: '/perfil/[username]',
      de: '/profil/[username]',
    },
    '/leaderboard': {
      en: '/leaderboard',
      tr: '/liderlik',
      es: '/clasificacion',
      de: '/bestenliste',
    },
    '/crews': {
      en: '/crews',
      tr: '/ekipler',
      es: '/equipos',
      de: '/crews',
    },
    '/auth/login': {
      en: '/auth/login',
      tr: '/auth/giris',
      es: '/auth/iniciar-sesion',
      de: '/auth/anmelden',
    },
    '/auth/register': {
      en: '/auth/register',
      tr: '/auth/kayit',
      es: '/auth/registrarse',
      de: '/auth/registrieren',
    },
  },
});

export type Locale = (typeof routing.locales)[number];
export type Pathname = keyof typeof routing.pathnames;
