export const defaultLang = 'tr' as const;
export const locales = ['tr', 'es', 'de'] as const;
export type Locale = (typeof locales)[number];

export const languageNames: Record<Locale, string> = {
  tr: 'Türkçe',
  es: 'Español',
  de: 'Deutsch',
};

export const languageFlags: Record<Locale, string> = {
  tr: '🇹🇷',
  es: '🇪🇸',
  de: '🇩🇪',
};

// Localized URL slugs per section. Source of truth for path generation.
export const routeSegments = {
  news: { tr: 'haberler', es: 'noticias', de: 'nachrichten' },
  guide: { tr: 'rehber', es: 'guia', de: 'leitfaden' },
} as const;

export type Section = keyof typeof routeSegments;

export function localizedPath(locale: Locale, section: Section, slug?: string): string {
  const seg = routeSegments[section][locale];
  return slug ? `/${locale}/${seg}/${slug}` : `/${locale}/${seg}`;
}

export function homePath(locale: Locale): string {
  return `/${locale}`;
}

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}

// hreflang lookup
export const hreflangMap: Record<Locale, string> = {
  tr: 'tr-TR',
  es: 'es-ES',
  de: 'de-DE',
};
