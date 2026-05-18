import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format } from 'date-fns';
import { tr, es, de, enUS } from 'date-fns/locale';
import type { Locale } from '@/types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const dateFnsLocales: Record<Locale, Parameters<typeof format>[2]> = {
  en: { locale: enUS },
  tr: { locale: tr },
  es: { locale: es },
  de: { locale: de },
};

export function formatDate(dateStr: string, locale: Locale, fmt = 'dd MMMM yyyy'): string {
  const date = new Date(dateStr);
  return format(date, fmt, dateFnsLocales[locale] ?? {});
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim();
}

export function truncate(text: string, length: number): string {
  if (text.length <= length) return text;
  return text.slice(0, length).replace(/\s+\S*$/, '') + '…';
}

export function buildUrl(base: string, ...segments: string[]): string {
  return [base.replace(/\/$/, ''), ...segments.map(s => s.replace(/^\//, ''))].join('/');
}
