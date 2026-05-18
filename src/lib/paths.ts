import type { Locale } from '@/types';

export function newsPath(locale: Locale): string {
  return locale === 'tr' ? 'haberler' : locale === 'es' ? 'noticias' : locale === 'de' ? 'nachrichten' : 'news';
}

export function guidesPath(locale: Locale): string {
  return locale === 'tr' ? 'rehber' : locale === 'es' ? 'guia' : locale === 'de' ? 'leitfaden' : 'guides';
}

export function forumPath(locale: Locale): string {
  return locale === 'es' ? 'foro' : 'forum';
}

export function theoriesPath(locale: Locale): string {
  return locale === 'tr' ? 'teoriler' : locale === 'es' ? 'teorias' : locale === 'de' ? 'theorien' : 'theories';
}

export function leaderboardPath(locale: Locale): string {
  return locale === 'tr' ? 'liderlik' : locale === 'es' ? 'clasificacion' : locale === 'de' ? 'bestenliste' : 'leaderboard';
}

export function profilePath(locale: Locale): string {
  return locale === 'tr' || locale === 'de' ? 'profil' : locale === 'es' ? 'perfil' : 'profile';
}

export function authPath(locale: Locale, page: 'login' | 'register'): string {
  if (locale === 'tr') return page === 'login' ? 'auth/giris' : 'auth/kayit';
  if (locale === 'es') return page === 'login' ? 'auth/iniciar-sesion' : 'auth/registrarse';
  if (locale === 'de') return page === 'login' ? 'auth/anmelden' : 'auth/registrieren';
  return `auth/${page}`;
}
