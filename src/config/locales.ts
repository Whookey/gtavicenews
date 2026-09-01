/**
 * The locale registry.
 *
 * next-intl needs the locale list at module scope (routing, middleware and
 * `generateStaticParams` all run before any database call), so this file is
 * the build-time source of truth and `public.locales` is its runtime mirror.
 *
 * Adding a language is three edits and no code change:
 *   1. append a row here
 *   2. add `src/messages/<code>.json`
 *   3. `INSERT INTO locales ...`
 *
 * Nothing else in the codebase may hard-code a locale list. Anything that
 * needs "all languages" imports LOCALES or LOCALE_CODES from here.
 */

export interface LocaleDef {
  /** URL segment and DB key. */
  code: string;
  /** Full BCP-47 tag for hreflang, <html lang> and schema.org inLanguage. */
  hreflang: string;
  /** Endonym — what speakers call the language, for the switcher. */
  name: string;
  englishName: string;
  dir: 'ltr' | 'rtl';
  /** Intl.DateTimeFormat locale. Usually the same as hreflang. */
  dateLocale: string;
}

export const LOCALES: readonly LocaleDef[] = [
  { code: 'en', hreflang: 'en-US', name: 'English',  englishName: 'English', dir: 'ltr', dateLocale: 'en-US' },
  { code: 'tr', hreflang: 'tr-TR', name: 'Türkçe',   englishName: 'Turkish', dir: 'ltr', dateLocale: 'tr-TR' },
  { code: 'de', hreflang: 'de-DE', name: 'Deutsch',  englishName: 'German',  dir: 'ltr', dateLocale: 'de-DE' },
  { code: 'es', hreflang: 'es-ES', name: 'Español',  englishName: 'Spanish', dir: 'ltr', dateLocale: 'es-ES' },
] as const;

export const DEFAULT_LOCALE = 'en';

export const LOCALE_CODES = LOCALES.map(l => l.code) as [string, ...string[]];

export type Locale = string;

const BY_CODE = new Map(LOCALES.map(l => [l.code, l]));

export function getLocale(code: string): LocaleDef {
  return BY_CODE.get(code) ?? BY_CODE.get(DEFAULT_LOCALE)!;
}

export function isLocale(code: string): boolean {
  return BY_CODE.has(code);
}

export function hreflangOf(code: string): string {
  return getLocale(code).hreflang;
}

/** Locales other than the given one — for "translate into" fan-out. */
export function otherLocales(code: string): LocaleDef[] {
  return LOCALES.filter(l => l.code !== code);
}
