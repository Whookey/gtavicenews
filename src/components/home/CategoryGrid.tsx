import { useTranslations } from 'next-intl';
import type { Locale } from '@/types';
import { cn } from '@/lib/utils';

const NEWS_PATH: Record<Locale, string> = {
  en: '/en/news',
  tr: '/tr/haberler',
  es: '/es/noticias',
  de: '/de/nachrichten',
};
const GUIDES_PATH: Record<Locale, string> = {
  en: '/en/guides',
  tr: '/tr/rehber',
  es: '/es/guia',
  de: '/de/leitfaden',
};

interface CategoryGridProps {
  locale: Locale;
}

export default function CategoryGrid({ locale }: CategoryGridProps) {
  const t = useTranslations();

  const categories = [
    {
      key: 'news',
      icon: '📰',
      label: t('categories.news'),
      href: NEWS_PATH[locale],
      accent: 'pink',
    },
    {
      key: 'leaks',
      icon: '🔓',
      label: t('categories.leaks'),
      href: NEWS_PATH[locale],
      accent: 'yellow',
    },
    {
      key: 'gameplay',
      icon: '🎮',
      label: t('categories.gameplay'),
      href: NEWS_PATH[locale],
      accent: 'cyan',
    },
    {
      key: 'characters',
      icon: '👤',
      label: t('categories.characters'),
      href: GUIDES_PATH[locale],
      accent: 'pink',
    },
    {
      key: 'map',
      icon: '🗺️',
      label: t('categories.map'),
      href: GUIDES_PATH[locale],
      accent: 'yellow',
    },
    {
      key: 'release',
      icon: '📅',
      label: t('categories.release'),
      href: NEWS_PATH[locale],
      accent: 'cyan',
    },
  ] as const;

  const accentStyles = {
    pink: 'border-neon-pink/20 group-hover:border-neon-pink/60 group-hover:shadow-neon-pink',
    yellow: 'border-neon-yellow/20 group-hover:border-neon-yellow/60 group-hover:shadow-neon-yellow',
    cyan: 'border-neon-cyan/20 group-hover:border-neon-cyan/60 group-hover:shadow-[0_0_18px_rgba(93,242,255,0.36)]',
  };

  const iconStyles = {
    pink: 'group-hover:drop-shadow-[0_0_8px_rgba(255,125,102,0.8)]',
    yellow: 'group-hover:drop-shadow-[0_0_8px_rgba(255,211,122,0.8)]',
    cyan: 'group-hover:drop-shadow-[0_0_8px_rgba(93,242,255,0.8)]',
  };

  return (
    <section className="py-8">
      <h2 className="font-display text-2xl sm:text-3xl tracking-widest uppercase neon-text-yellow mb-8 reveal">
        {t('sections.categories')}
      </h2>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        {categories.map((cat, i) => (
          <a
            key={cat.key}
            href={cat.href}
            className={cn(
              'group relative flex flex-col items-center justify-center gap-3 p-5 rounded-2xl',
              'bg-bg-card border transition-all duration-300',
              'hover:-translate-y-1.5',
              accentStyles[cat.accent],
              'reveal',
            )}
            style={{ transitionDelay: `${i * 0.05}s` }}
          >
            <span
              className={cn(
                'text-3xl transition-all duration-300',
                iconStyles[cat.accent],
              )}
              aria-hidden
            >
              {cat.icon}
            </span>
            <span className="font-display text-xs tracking-widest uppercase text-ink-muted group-hover:text-ink transition-colors">
              {cat.label}
            </span>
          </a>
        ))}
      </div>
    </section>
  );
}
