'use client';

import { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import type { Locale } from '@/types';

interface FooterProps {
  locale: Locale;
}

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

const LOCALES: Locale[] = ['tr', 'es', 'de'];
const FLAGS: Record<Locale, string> = { tr: '🇹🇷', es: '🇪🇸', de: '🇩🇪' };
const LANG_NAMES: Record<Locale, string> = { tr: 'Türkçe', es: 'Español', de: 'Deutsch' };

export default function Footer({ locale }: FooterProps) {
  const t = useTranslations();
  const year = new Date().getFullYear();

  return (
    <footer className="relative mt-auto border-t border-white/8 bg-gradient-to-b from-bg to-bg-deep">
      {/* Top neon line */}
      <div className="h-px bg-neon-gradient opacity-30" />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 lg:gap-12">

          {/* Brand */}
          <div className="lg:col-span-2">
            <a href={`/${locale}`} className="group inline-flex items-center gap-3 mb-4">
              <span className="relative inline-flex items-center justify-center w-10 h-10 rounded-xl bg-vice-gradient border border-neon-cyan/30 overflow-hidden">
                <span className="font-display text-neon-yellow text-lg leading-none relative z-10">V</span>
              </span>
              <span className="flex flex-col leading-none">
                <span className="font-display text-xl tracking-[0.18em] text-ink group-hover:neon-text-yellow transition-all">
                  GTAVICE
                </span>
                <span className="font-mono text-[0.6rem] text-neon-cyan tracking-[0.32em]">NEWS</span>
              </span>
            </a>
            <p className="text-ink-muted text-sm leading-relaxed max-w-xs">
              {t('footer.aboutText')}
            </p>

            {/* Language switcher */}
            <div className="mt-6 flex flex-wrap gap-2">
              {LOCALES.map(l => (
                <a
                  key={l}
                  href={`/${l}`}
                  aria-label={LANG_NAMES[l]}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full font-mono text-xs border transition-all duration-200 ${
                    l === locale
                      ? 'border-neon-cyan/60 text-neon-cyan bg-neon-cyan/5'
                      : 'border-white/10 text-ink-muted hover:border-neon-yellow/40 hover:text-neon-yellow'
                  }`}
                >
                  <span>{FLAGS[l]}</span>
                  <span className="tracking-widest uppercase">{l}</span>
                </a>
              ))}
            </div>
          </div>

          {/* Explore */}
          <div>
            <h3 className="font-display text-base tracking-widest uppercase text-neon-yellow mb-4">
              {t('footer.explore')}
            </h3>
            <ul className="space-y-2.5">
              {[
                { href: `/${locale}`, label: t('nav.home') },
                { href: NEWS_PATH[locale], label: t('nav.news') },
                { href: GUIDES_PATH[locale], label: t('nav.guides') },
              ].map(({ href, label }) => (
                <li key={href}>
                  <a
                    href={href}
                    className="text-ink-muted text-sm hover:text-neon-yellow transition-colors duration-200"
                  >
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h3 className="font-display text-base tracking-widest uppercase text-neon-yellow mb-4">
              {t('footer.legal')}
            </h3>
            <ul className="space-y-2.5">
              {[
                { href: `/${locale}/privacy`, label: t('footer.privacy') },
                { href: `/${locale}/terms`, label: t('footer.terms') },
                { href: `/${locale}/contact`, label: t('footer.contact') },
              ].map(({ href, label }) => (
                <li key={href}>
                  <a
                    href={href}
                    className="text-ink-muted text-sm hover:text-neon-yellow transition-colors duration-200"
                  >
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-12 pt-6 border-t border-white/8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-ink-dim text-xs text-center sm:text-left">
            &copy; {year} {t('site.name')}. {t('footer.copyright')}
          </p>
          <p className="text-ink-dim text-xs text-center sm:text-right max-w-md leading-relaxed">
            {t('footer.disclaimer')}
          </p>
        </div>
      </div>

      {/* Back to top */}
      <BackToTop label={t('misc.backToTop')} />
    </footer>
  );
}

function BackToTop({ label }: { label: string }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 600);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label={label}
      className={`fixed bottom-6 right-6 z-40 w-11 h-11 rounded-xl bg-bg-card border border-neon-cyan/30 text-ink-muted hover:text-neon-yellow hover:border-neon-yellow/60 transition-all duration-300 hover:shadow-neon-yellow flex items-center justify-center ${
        visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2 pointer-events-none'
      }`}
    >
      <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden>
        <path d="M7 12V2M2 7l5-5 5 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}
