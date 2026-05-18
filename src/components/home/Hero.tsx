'use client';

import { useEffect, useRef } from 'react';
import { useTranslations } from 'next-intl';
import type { Locale } from '@/types';
import Countdown from './Countdown';
import NeonParticles from '@/components/common/NeonParticles';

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

interface HeroProps {
  locale: Locale;
}

export default function Hero({ locale }: HeroProps) {
  const t = useTranslations();
  const heroRef = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);

  // Parallax on scroll
  useEffect(() => {
    const hero = heroRef.current;
    if (!hero) return;
    const onScroll = () => {
      const offset = window.scrollY * 0.12;
      hero.style.setProperty('--parallax-y', `${offset}px`);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Stagger letter animation on title
  useEffect(() => {
    const title = titleRef.current;
    if (!title) return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const letters = title.querySelectorAll<HTMLSpanElement>('.stagger-letter');
    letters.forEach((el, i) => {
      setTimeout(() => {
        el.style.transition = 'opacity 0.5s ease, transform 0.6s cubic-bezier(0.22,1,0.36,1)';
        el.style.opacity = '1';
        el.style.transform = 'none';
      }, 100 + i * 55);
    });
  }, []);

  const titleChars = t('hero.title').split('');

  return (
    <section
      ref={heroRef}
      className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden"
      aria-label={t('hero.eyebrow')}
      style={{ paddingTop: '6rem' }}
    >
      {/* Background layers */}
      <div
        className="absolute inset-0 bg-vice-gradient opacity-15"
        style={{ transform: 'translateY(var(--parallax-y, 0px))' }}
        aria-hidden
      />

      {/* Vice City skyline SVG silhouette */}
      <div
        className="absolute bottom-0 left-0 right-0 h-64 sm:h-80 lg:h-96 opacity-20 pointer-events-none"
        style={{ transform: 'translateY(var(--parallax-y, 0px))' }}
        aria-hidden
      >
        <svg viewBox="0 0 1440 320" preserveAspectRatio="xMidYMax slice" className="w-full h-full">
          <path
            d="M0,320 L0,280 L40,280 L40,220 L60,220 L60,200 L80,200 L80,240 L100,240 L100,180 L110,180 L110,160 L130,160 L130,180 L150,180 L150,240 L180,240 L180,200 L200,200 L200,160 L220,160 L220,140 L240,140 L240,200 L280,200 L280,160 L300,160 L300,120 L320,120 L320,100 L340,100 L340,80 L360,80 L360,60 L380,60 L380,100 L400,100 L400,140 L420,140 L420,120 L440,120 L440,160 L480,160 L480,140 L500,140 L500,100 L520,100 L520,80 L540,80 L540,100 L560,100 L560,140 L600,140 L600,180 L640,180 L640,160 L660,160 L660,120 L680,120 L680,80 L700,80 L700,60 L720,60 L720,40 L740,40 L740,80 L760,80 L760,120 L800,120 L800,160 L840,160 L840,200 L880,200 L880,160 L900,160 L900,140 L920,140 L920,120 L940,120 L940,100 L960,100 L960,80 L980,80 L980,100 L1000,100 L1000,140 L1040,140 L1040,180 L1080,180 L1080,200 L1120,200 L1120,180 L1140,180 L1140,160 L1160,160 L1160,140 L1180,140 L1180,160 L1200,160 L1200,200 L1240,200 L1240,240 L1280,240 L1280,260 L1300,260 L1300,240 L1320,240 L1320,260 L1360,260 L1360,280 L1400,280 L1400,300 L1440,300 L1440,320 Z"
            fill="url(#skylineGrad)"
          />
          <defs>
            <linearGradient id="skylineGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ff7d66" stopOpacity="0.8" />
              <stop offset="100%" stopColor="#ffd37a" stopOpacity="0.4" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      <div className="absolute inset-0 grid-bg opacity-30 pointer-events-none" aria-hidden />
      <div className="absolute inset-0 scanlines pointer-events-none" aria-hidden />

      {/* Particles */}
      <NeonParticles />

      {/* Content */}
      <div className="relative z-10 w-full max-w-5xl mx-auto px-4 sm:px-6 text-center">
        {/* Eyebrow */}
        <div className="mb-6 flex items-center justify-center gap-3 reveal">
          <span className="live-dot" aria-hidden />
          <span className="font-mono text-[0.65rem] tracking-[0.35em] uppercase text-neon-pink">
            {t('hero.eyebrow')}
          </span>
        </div>

        {/* Breaking tag */}
        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-neon-pink/30 bg-neon-pink/8 px-4 py-1.5 reveal">
          <span className="font-mono text-[0.6rem] tracking-[0.3em] uppercase text-neon-pink">
            {t('hero.breakingTag')}
          </span>
        </div>

        {/* Main title */}
        <h1
          ref={titleRef}
          className="font-display text-7xl sm:text-8xl md:text-9xl lg:text-[10rem] xl:text-[12rem] leading-none tracking-[0.04em] mb-4"
          aria-label={t('hero.title')}
        >
          {titleChars.map((char, i) => (
            <span
              key={i}
              className="stagger-letter neon-text-yellow"
              aria-hidden
            >
              {char === ' ' ? ' ' : char}
            </span>
          ))}
        </h1>

        {/* Subtitle */}
        <p className="font-display text-xl sm:text-2xl md:text-3xl tracking-[0.2em] uppercase text-neon-pink mb-6 reveal animate-flicker">
          {t('hero.subtitle')}
        </p>

        {/* Lead */}
        <p className="max-w-xl mx-auto text-ink-muted text-base sm:text-lg leading-relaxed mb-10 reveal">
          {t('hero.lead')}
        </p>

        {/* CTA buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-14 reveal">
          <a href={NEWS_PATH[locale]} className="btn-neon">
            {t('hero.ctaPrimary')}
          </a>
          <a href={GUIDES_PATH[locale]} className="btn-ghost">
            {t('hero.ctaSecondary')}
          </a>
        </div>

        {/* Countdown */}
        <div className="reveal">
          <Countdown />
        </div>
      </div>

      {/* Bottom gradient fade */}
      <div
        className="absolute bottom-0 left-0 right-0 h-40 pointer-events-none"
        style={{ background: 'linear-gradient(to bottom, transparent, #08131a)' }}
        aria-hidden
      />
    </section>
  );
}
