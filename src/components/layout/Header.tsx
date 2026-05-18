'use client';

import { useState, useEffect, useCallback } from 'react';
import { useTranslations } from 'next-intl';
import { usePathname } from 'next/navigation';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/utils';
import type { Locale } from '@/types';

interface HeaderProps {
  locale: Locale;
}

const LOCALES: Locale[] = ['tr', 'es', 'de'];
const FLAGS: Record<Locale, string> = { tr: '🇹🇷', es: '🇪🇸', de: '🇩🇪' };
const LANG_NAMES: Record<Locale, string> = { tr: 'Türkçe', es: 'Español', de: 'Deutsch' };

const NEWS_PATH: Record<Locale, string> = {
  tr: '/tr/haberler',
  es: '/es/noticias',
  de: '/de/nachrichten',
};

const GUIDES_PATH: Record<Locale, string> = {
  tr: '/tr/rehber',
  es: '/es/guia',
  de: '/de/leitfaden',
};

export default function Header({ locale }: HeaderProps) {
  const t = useTranslations();
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const onScroll = useCallback(() => {
    setScrolled(window.scrollY > 24);
  }, []);

  useEffect(() => {
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [onScroll]);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [menuOpen]);

  // Close menu on route change
  useEffect(() => { setMenuOpen(false); }, [pathname]);

  const homeHref = `/${locale}`;

  const navItems = [
    { href: homeHref, label: t('nav.home'), key: 'home' },
    { href: NEWS_PATH[locale], label: t('nav.news'), key: 'news' },
    { href: GUIDES_PATH[locale], label: t('nav.guides'), key: 'guides' },
  ];

  function isActive(href: string) {
    if (href === homeHref) return pathname === homeHref || pathname === `/${locale}`;
    return pathname.startsWith(href);
  }

  const ticker = `${t('misc.breakingNews')} • ${t('hero.title')} • ${t('hero.subtitle')} • 19.11.2026 • VICE CITY RETURNS • ★ • LUCIA & JASON • ★ • ROCKSTAR GAMES • ★`;

  return (
    <header
      className={cn(
        'fixed top-0 left-0 right-0 z-50 transition-all duration-300',
        scrolled && 'is-scrolled',
      )}
    >
      {/* Breaking news ticker */}
      <div className="relative overflow-hidden bg-neon-gradient text-bg shadow-[0_10px_30px_rgba(93,242,255,0.14)]">
        <div
          className="absolute left-0 top-0 bottom-0 w-20 z-10 pointer-events-none"
          style={{ background: 'linear-gradient(90deg,rgba(8,19,26,0.55),transparent)' }}
        />
        <div
          className="absolute right-0 top-0 bottom-0 w-20 z-10 pointer-events-none"
          style={{ background: 'linear-gradient(270deg,rgba(8,19,26,0.55),transparent)' }}
        />
        <div className="relative h-7 flex items-center">
          <div className="flex shrink-0 whitespace-nowrap animate-ticker font-display tracking-widest text-xs">
            {[0, 1].map(i => (
              <span key={i} className="inline-flex items-center px-6">
                <span className="live-dot mr-3" aria-hidden />
                <span>{ticker}</span>
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Main nav shell */}
      <div
        className={cn(
          'transition-all duration-300',
          scrolled
            ? 'bg-bg-deep/94 backdrop-blur-[18px] border-b border-neon-cyan/16 shadow-[0_12px_28px_rgba(0,0,0,0.28)]'
            : 'bg-gradient-to-b from-bg/72 to-bg/42 border-b border-white/5',
        )}
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div
            className={cn(
              'flex items-center justify-between transition-all duration-300',
              scrolled ? 'py-2.5' : 'py-4',
            )}
          >
            {/* Logo */}
            <a href={homeHref} className="group flex items-center gap-3" aria-label={t('site.name')}>
              <span className="relative inline-flex items-center justify-center w-10 h-10 rounded-xl bg-vice-gradient border border-neon-cyan/30 shadow-neon-pink overflow-hidden">
                <span className="absolute inset-0 opacity-35" style={{ backgroundImage: 'linear-gradient(rgba(93,242,255,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(255,125,102,0.06) 1px, transparent 1px)', backgroundSize: '8px 8px' }} />
                <span className="absolute inset-x-[18%] top-[18%] h-[38%] rounded-full bg-white/20 blur-md" />
                <span className="font-display text-neon-yellow text-lg leading-none relative z-10">V</span>
              </span>
              <span className="flex flex-col leading-none">
                <span className="font-display text-xl tracking-[0.18em] text-ink group-hover:neon-text-yellow transition-all">
                  GTAVICE
                </span>
                <span className="font-mono text-[0.6rem] text-neon-cyan tracking-[0.32em]">NEWS</span>
              </span>
            </a>

            {/* Desktop nav */}
            <nav className="hidden lg:flex items-center gap-7" aria-label="Main navigation">
              {navItems.map(item => (
                <a
                  key={item.key}
                  href={item.href}
                  aria-current={isActive(item.href) ? 'page' : undefined}
                  className={cn('nav-link', isActive(item.href) && 'active')}
                >
                  {item.label}
                </a>
              ))}
              {/* Language switcher */}
              <div className="ml-3 flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-2 py-1.5">
                {LOCALES.map(l => (
                  <a
                    key={l}
                    href={`/${l}`}
                    aria-label={LANG_NAMES[l]}
                    className={cn(
                      'lang-pill',
                      l === locale && 'lang-pill--active',
                    )}
                  >
                    <span className="font-mono text-[0.58rem] tracking-[0.25em]">{l.toUpperCase()}</span>
                  </a>
                ))}
              </div>
            </nav>

            {/* Tablet lang pills */}
            <div className="hidden md:flex lg:hidden items-center gap-1 rounded-full border border-white/10 bg-white/5 px-2 py-1.5">
              {LOCALES.map(l => (
                <a
                  key={l}
                  href={`/${l}`}
                  aria-label={LANG_NAMES[l]}
                  className={cn('lang-pill', l === locale && 'lang-pill--active')}
                >
                  <span className="font-mono text-[0.58rem] tracking-[0.22em]">{l.toUpperCase()}</span>
                </a>
              ))}
            </div>

            {/* Hamburger */}
            <button
              type="button"
              onClick={() => setMenuOpen(v => !v)}
              aria-label="Menu"
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl border border-white/10 text-ink hover:text-neon-yellow hover:border-neon-cyan/60 transition-colors"
            >
              {menuOpen ? (
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden>
                  <path d="M1 1l12 12M13 1L1 13" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
              ) : (
                <svg width="18" height="14" viewBox="0 0 18 14" fill="none" aria-hidden>
                  <path d="M1 1h16M1 7h16M1 13h16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu overlay */}
      <div
        id="mobile-menu"
        role="dialog"
        aria-modal="true"
        aria-label="Navigation menu"
        className={cn(
          'lg:hidden fixed inset-0 top-0 bg-bg-deep/95 backdrop-blur-xl z-40 transition-all duration-300',
          menuOpen ? 'opacity-100 visible' : 'opacity-0 invisible pointer-events-none',
        )}
      >
        <div className="h-full flex flex-col pt-28 px-6 pb-10">
          {/* Language switcher */}
          <div className="mb-8">
            <div className="font-mono text-[0.65rem] uppercase tracking-[0.3em] text-ink-muted mb-3">
              {t('nav.language')}
            </div>
            <div className="flex flex-wrap gap-3">
              {LOCALES.map(l => (
                <a
                  key={l}
                  href={`/${l}`}
                  className={cn(
                    'px-4 py-2 rounded-full font-display tracking-widest text-sm border transition-all',
                    l === locale
                      ? 'border-neon-cyan/70 text-neon-cyan shadow-neon-yellow'
                      : 'border-white/10 text-ink hover:border-neon-yellow/60 hover:text-neon-yellow',
                  )}
                >
                  <span className="mr-2">{FLAGS[l]}</span>
                  {LANG_NAMES[l]}
                </a>
              ))}
            </div>
          </div>

          {/* Nav links */}
          <nav className="flex-1 flex flex-col gap-6" aria-label="Mobile navigation">
            {navItems.map((item, idx) => (
              <a
                key={item.key}
                href={item.href}
                aria-current={isActive(item.href) ? 'page' : undefined}
                onClick={() => setMenuOpen(false)}
                className={cn(
                  'font-display text-4xl tracking-widest uppercase border-b border-white/10 pb-4 transition-colors',
                  isActive(item.href) ? 'text-neon-yellow' : 'text-ink hover:text-neon-yellow',
                )}
                style={{
                  animationDelay: `${idx * 0.06}s`,
                  ...(menuOpen ? { animation: 'mobileItemIn 0.45s cubic-bezier(0.22,1,0.36,1) backwards' } : {}),
                }}
              >
                {item.label}
              </a>
            ))}
          </nav>
        </div>
      </div>

      <style>{`
        @keyframes mobileItemIn {
          from { opacity: 0; transform: translateX(-24px); }
          to { opacity: 1; transform: translateX(0); }
        }
      `}</style>
    </header>
  );
}
