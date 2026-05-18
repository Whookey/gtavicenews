'use client';

import { useEffect, useRef } from 'react';
import { useTranslations } from 'next-intl';
import { forumPath, theoriesPath } from '@/lib/paths';
import type { Locale } from '@/types';
import Countdown from './Countdown';
import NeonParticles from '@/components/common/NeonParticles';

export default function Hero({ locale }: { locale: Locale }) {
  const t = useTranslations();
  const heroRef = useRef<HTMLElement>(null);
  const skylineRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const hero = heroRef.current;
    const skyline = skylineRef.current;
    if (!hero) return;
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = window.scrollY;
        hero.style.setProperty('--parallax-y', `${y * 0.08}px`);
        if (skyline) {
          skyline.style.setProperty('--sky-back', `${y * 0.03}px`);
          skyline.style.setProperty('--sky-mid', `${y * 0.06}px`);
          skyline.style.setProperty('--sky-front', `${y * 0.11}px`);
        }
        ticking = false;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const title = titleRef.current;
    if (!title) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      title.querySelectorAll<HTMLSpanElement>('.stagger-letter').forEach(el => {
        el.style.opacity = '1';
        el.style.transform = 'none';
      });
      return;
    }
    title.querySelectorAll<HTMLSpanElement>('.stagger-letter').forEach((el, i) => {
      setTimeout(() => {
        el.style.transition = 'opacity 0.5s ease, transform 0.6s cubic-bezier(0.22,1,0.36,1)';
        el.style.opacity = '1';
        el.style.transform = 'none';
      }, 80 + i * 50);
    });
  }, []);

  const titleChars = 'GTA VI'.split('');

  return (
    <section
      ref={heroRef}
      className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden"
      aria-label="GTA VI Community Hub"
      style={{ paddingTop: '4rem' }}
    >
      {/* Sky background */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: 'linear-gradient(180deg, #030810 0%, #07121e 28%, #0c1e2e 52%, #1a2a3a 70%, #2a1a1a 84%, #1f0e0e 100%)',
          transform: 'translateY(var(--parallax-y, 0px))',
          willChange: 'transform',
        }}
        aria-hidden
      />

      {/* Stars — CSS background, zero DOM nodes */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: `
            radial-gradient(1px 1px at 14% 8%, rgba(255,255,255,0.22) 0%, transparent 100%),
            radial-gradient(1px 1px at 27% 19%, rgba(255,255,255,0.15) 0%, transparent 100%),
            radial-gradient(1px 1px at 43% 5%, rgba(255,255,255,0.18) 0%, transparent 100%),
            radial-gradient(1px 1px at 62% 12%, rgba(255,255,255,0.12) 0%, transparent 100%),
            radial-gradient(1px 1px at 78% 7%, rgba(255,255,255,0.20) 0%, transparent 100%),
            radial-gradient(1px 1px at 91% 15%, rgba(255,255,255,0.14) 0%, transparent 100%),
            radial-gradient(2px 2px at 7%  22%, rgba(255,255,255,0.16) 0%, transparent 100%),
            radial-gradient(1px 1px at 35% 28%, rgba(255,255,255,0.10) 0%, transparent 100%),
            radial-gradient(1px 1px at 54% 33%, rgba(255,255,255,0.13) 0%, transparent 100%),
            radial-gradient(2px 2px at 72% 24%, rgba(255,255,255,0.18) 0%, transparent 100%),
            radial-gradient(1px 1px at 85% 31%, rgba(255,255,255,0.11) 0%, transparent 100%),
            radial-gradient(1px 1px at 19% 38%, rgba(255,255,255,0.09) 0%, transparent 100%),
            radial-gradient(1px 1px at 48% 42%, rgba(255,255,255,0.15) 0%, transparent 100%),
            radial-gradient(2px 2px at 66% 39%, rgba(255,255,255,0.12) 0%, transparent 100%),
            radial-gradient(1px 1px at 93% 44%, rgba(255,255,255,0.17) 0%, transparent 100%),
            radial-gradient(1px 1px at 3%  50%, rgba(255,255,255,0.10) 0%, transparent 100%),
            radial-gradient(1px 1px at 31% 55%, rgba(255,255,255,0.14) 0%, transparent 100%),
            radial-gradient(2px 2px at 57% 51%, rgba(255,255,255,0.19) 0%, transparent 100%),
            radial-gradient(1px 1px at 82% 58%, rgba(255,255,255,0.11) 0%, transparent 100%),
            radial-gradient(1px 1px at 22% 62%, rgba(255,255,255,0.08) 0%, transparent 100%)
          `,
        }}
        aria-hidden
      />

      {/* Horizon glow */}
      <div
        className="absolute pointer-events-none"
        style={{
          bottom: '30%', left: '50%', transform: 'translateX(-50%)',
          width: '800px', height: '160px',
          background: 'radial-gradient(ellipse at 50% 100%, rgba(255,120,60,0.2) 0%, rgba(255,80,40,0.1) 40%, transparent 75%)',
          filter: 'blur(20px)',
        }}
        aria-hidden
      />

      {/* City Skyline */}
      <div ref={skylineRef} className="absolute bottom-0 left-0 right-0 pointer-events-none" aria-hidden>
        {/* Back layer */}
        <div style={{ transform: 'translateY(var(--sky-back, 0px))', willChange: 'transform' }}>
          <svg viewBox="0 0 1440 480" preserveAspectRatio="xMidYMax slice" className="w-full" style={{ height: '70vh', maxHeight: '520px' }}>
            <defs>
              <linearGradient id="bldBack" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#162232" stopOpacity="0.88" />
                <stop offset="100%" stopColor="#0d1c28" stopOpacity="1" />
              </linearGradient>
            </defs>
            <path d="M0,480 L0,360 L30,360 L30,310 L50,310 L50,260 L70,260 L70,240 L80,240 L80,260 L100,260 L100,310 L120,310 L120,280 L140,280 L140,230 L160,230 L160,190 L180,190 L180,165 L200,165 L200,145 L210,145 L210,165 L230,165 L230,190 L250,190 L250,230 L270,230 L270,280 L300,280 L300,240 L330,240 L330,185 L360,185 L360,145 L390,145 L390,110 L410,110 L410,90 L430,90 L430,75 L450,75 L450,90 L470,90 L470,110 L500,110 L500,145 L530,145 L530,185 L560,185 L560,210 L590,210 L590,175 L620,175 L620,135 L650,135 L650,105 L680,105 L680,80 L700,80 L700,60 L720,60 L720,45 L740,45 L740,60 L760,60 L760,80 L790,80 L790,105 L820,105 L820,135 L850,135 L850,175 L880,175 L880,200 L920,200 L920,160 L960,160 L960,120 L1000,120 L1000,85 L1030,85 L1030,60 L1050,60 L1050,42 L1070,42 L1070,60 L1090,60 L1090,85 L1120,85 L1120,120 L1150,120 L1150,160 L1180,160 L1180,200 L1220,200 L1220,230 L1260,230 L1260,260 L1300,260 L1300,290 L1340,290 L1340,320 L1440,320 L1440,480 Z" fill="url(#bldBack)" />
            <g opacity="0.28" fill="#ffd37a">
              {[120,200,280,360,440,520,600,700,800,900,1000,1100].map((x, i) => (
                <g key={i}>
                  <rect x={x} y={160 + (i%3)*20} width="4" height="6" rx="1" />
                  <rect x={x+14} y={180 + (i%2)*12} width="4" height="6" rx="1" />
                </g>
              ))}
            </g>
          </svg>
        </div>

        {/* Mid layer */}
        <div className="absolute bottom-0 left-0 right-0" style={{ transform: 'translateY(var(--sky-mid, 0px))', willChange: 'transform' }}>
          <svg viewBox="0 0 1440 400" preserveAspectRatio="xMidYMax slice" className="w-full" style={{ height: '60vh', maxHeight: '440px' }}>
            <defs>
              <linearGradient id="bldMid2" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#1e3246" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#0f1e2c" stopOpacity="1" />
              </linearGradient>
              <filter id="gm2"><feGaussianBlur stdDeviation="2.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
            </defs>
            <path d="M0,400 L0,300 L20,300 L20,270 L35,270 L35,248 L42,248 L42,240 L50,240 L50,248 L58,248 L58,270 L75,270 L75,300 L85,300 L85,255 L95,255 L95,225 L102,225 L102,208 L108,208 L108,198 L114,198 L114,208 L120,208 L120,225 L128,225 L128,255 L145,255 L145,300 L160,300 L160,260 L175,260 L175,225 L185,225 L185,200 L195,200 L195,178 L202,178 L202,165 L208,165 L208,158 L214,158 L214,165 L220,165 L220,178 L228,178 L228,200 L238,200 L238,225 L252,225 L252,260 L270,260 L270,300 L285,300 L285,265 L300,265 L300,235 L312,235 L312,212 L320,212 L320,195 L326,195 L326,185 L332,185 L332,195 L338,195 L338,212 L348,212 L348,235 L360,235 L360,265 L378,265 L378,300 L395,300 L395,260 L410,260 L410,230 L422,230 L422,205 L430,205 L430,188 L436,188 L436,178 L442,178 L442,170 L448,170 L448,178 L454,178 L454,188 L460,188 L460,205 L470,205 L470,230 L482,230 L482,260 L498,260 L498,300 L515,300 L515,265 L530,265 L530,235 L542,235 L542,212 L550,212 L550,195 L558,195 L558,185 L564,185 L564,195 L570,195 L570,212 L580,212 L580,235 L592,235 L592,265 L610,265 L610,300 L628,300 L628,260 L645,260 L645,228 L658,228 L658,205 L668,205 L668,188 L675,188 L675,178 L682,178 L682,170 L688,170 L688,162 L694,162 L694,170 L700,170 L700,178 L708,178 L708,188 L716,188 L716,205 L726,205 L726,228 L740,228 L740,260 L758,260 L758,300 L778,300 L778,268 L795,268 L795,240 L808,240 L808,218 L818,218 L818,200 L826,200 L826,190 L832,190 L832,200 L838,200 L838,218 L848,218 L848,240 L862,240 L862,268 L880,268 L880,300 L900,300 L900,265 L918,265 L918,238 L930,238 L930,215 L940,215 L940,198 L948,198 L948,188 L955,188 L955,198 L962,198 L962,215 L972,215 L972,238 L985,238 L985,265 L1005,265 L1005,300 L1025,300 L1025,268 L1042,268 L1042,240 L1055,240 L1055,218 L1065,218 L1065,200 L1073,200 L1073,190 L1080,190 L1080,200 L1087,200 L1087,218 L1097,218 L1097,240 L1110,240 L1110,268 L1128,268 L1128,300 L1148,300 L1148,265 L1165,265 L1165,235 L1178,235 L1178,212 L1188,212 L1188,195 L1196,195 L1196,185 L1202,185 L1202,195 L1208,195 L1208,212 L1218,212 L1218,235 L1232,235 L1232,265 L1252,265 L1252,300 L1275,300 L1275,280 L1295,280 L1295,265 L1310,265 L1310,280 L1330,280 L1330,300 L1360,300 L1360,320 L1440,320 L1440,400 Z" fill="url(#bldMid2)" />
            <g fill="#5df2ff" opacity="0.2" filter="url(#gm2)">
              <polygon points="200,155 203,144 206,155" />
              <polygon points="448,158 451,146 454,158" />
              <polygon points="688,158 691,146 694,158" />
              <polygon points="955,185 958,173 961,185" />
              <polygon points="1202,182 1205,170 1208,182" />
            </g>
            <g opacity="0.5">
              {[100,180,280,380,460,560,650,750,850,960,1060,1160].map((x, i) => (
                <g key={i}>
                  <rect x={x} y={195 + (i%3)*16} width="5" height="7" rx="1" fill="#ffd37a" opacity={0.5}/>
                  <rect x={x+14} y={210 + (i%2)*12} width="5" height="7" rx="1" fill="#ff9060" opacity={0.4}/>
                </g>
              ))}
            </g>
          </svg>
        </div>

        {/* Front layer */}
        <div className="absolute bottom-0 left-0 right-0" style={{ transform: 'translateY(var(--sky-front, 0px))', willChange: 'transform' }}>
          <svg viewBox="0 0 1440 260" preserveAspectRatio="xMidYMax slice" className="w-full" style={{ height: '48vh', maxHeight: '360px' }}>
            <defs>
              <linearGradient id="bldFront2" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0a1f30" stopOpacity="1" />
                <stop offset="100%" stopColor="#050e18" stopOpacity="1" />
              </linearGradient>
              <filter id="gf2"><feGaussianBlur stdDeviation="2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
            </defs>
            <path d="M0,260 L0,200 L30,200 L30,185 L45,185 L45,172 L55,172 L55,162 L65,162 L65,154 L72,154 L72,148 L78,148 L78,154 L84,154 L84,162 L94,162 L94,172 L108,172 L108,185 L125,185 L125,200 L145,200 L145,188 L160,188 L160,172 L172,172 L172,158 L180,158 L180,148 L188,148 L188,140 L195,140 L195,134 L200,134 L200,140 L205,140 L205,148 L212,148 L212,158 L220,158 L220,172 L232,172 L232,188 L250,188 L250,200 L270,200 L270,185 L285,185 L285,168 L298,168 L298,155 L308,155 L308,144 L315,144 L315,136 L322,136 L322,130 L328,130 L328,136 L334,136 L334,144 L342,144 L342,155 L352,155 L352,168 L365,168 L365,185 L385,185 L385,200 L408,200 L408,188 L422,188 L422,172 L434,172 L434,158 L444,158 L444,148 L451,148 L451,140 L458,140 L458,133 L464,133 L464,140 L470,140 L470,148 L478,148 L478,158 L488,158 L488,172 L500,172 L500,188 L515,188 L515,200 L535,200 L535,188 L550,188 L550,172 L562,172 L562,158 L572,158 L572,148 L579,148 L579,140 L586,140 L586,133 L592,133 L592,140 L598,140 L598,148 L606,148 L606,158 L616,158 L616,172 L628,172 L628,188 L645,188 L645,200 L665,200 L665,188 L680,188 L680,172 L692,172 L692,158 L702,158 L702,148 L710,148 L710,140 L717,140 L717,133 L723,133 L723,140 L729,140 L729,148 L737,148 L737,158 L747,158 L747,172 L759,172 L759,188 L776,188 L776,200 L796,200 L796,188 L812,188 L812,172 L824,172 L824,158 L834,158 L834,148 L841,148 L841,140 L848,140 L848,133 L854,133 L854,140 L860,140 L860,148 L868,148 L868,158 L878,158 L878,172 L890,172 L890,188 L907,188 L907,200 L928,200 L928,188 L944,188 L944,172 L956,172 L956,158 L966,158 L966,148 L973,148 L973,140 L980,140 L980,133 L986,133 L986,140 L992,140 L992,148 L1000,148 L1000,158 L1010,158 L1010,172 L1022,172 L1022,188 L1038,188 L1038,200 L1058,200 L1058,188 L1074,188 L1074,175 L1086,175 L1086,162 L1096,162 L1096,152 L1103,152 L1103,144 L1110,144 L1110,152 L1117,152 L1117,162 L1127,162 L1127,175 L1140,175 L1140,188 L1158,188 L1158,200 L1178,200 L1178,210 L1200,210 L1200,218 L1220,218 L1220,210 L1240,210 L1240,218 L1265,218 L1265,210 L1290,210 L1290,220 L1320,220 L1320,215 L1350,215 L1350,222 L1440,222 L1440,260 Z" fill="url(#bldFront2)" />
            <g filter="url(#gf2)">
              <text x="70" y="146" fontSize="5.5" fill="#ff7d66" opacity="0.65" fontFamily="monospace">HOTEL</text>
              <text x="322" y="128" fontSize="5.5" fill="#5df2ff" opacity="0.65" fontFamily="monospace">VERSACE</text>
              <text x="458" y="131" fontSize="5.5" fill="#ffd37a" opacity="0.65" fontFamily="monospace">CASINO</text>
              <text x="717" y="131" fontSize="5.5" fill="#ff7d66" opacity="0.65" fontFamily="monospace">VICE</text>
              <text x="848" y="131" fontSize="5.5" fill="#5df2ff" opacity="0.65" fontFamily="monospace">OCEAN</text>
              <text x="980" y="131" fontSize="5.5" fill="#ffd37a" opacity="0.65" fontFamily="monospace">PLAZA</text>
            </g>
            {([
              {x:55,h:55,s:1},{x:190,h:70,s:0.9},{x:465,h:62,s:1.05},{x:635,h:74,s:0.95},
              {x:780,h:65,s:1},{x:900,h:72,s:0.9},{x:1058,h:68,s:1.05},{x:1180,h:60,s:0.95},
            ] as {x:number;h:number;s:number}[]).map(({ x, h, s }, i) => (
              <g key={i} transform={`translate(${x},216) scale(${s})`} opacity="0.8">
                <path d={`M0,0 Q${1+(i%2)*2},${-h*0.4} ${3},${-h}`} stroke="#0d2818" strokeWidth="3" fill="none" strokeLinecap="round"/>
                <g transform={`translate(3,${-h})`} fill="#0d2818">
                  <path d="M0,0 Q-18,-6 -25,-4 Q-14,-2 0,0Z"/>
                  <path d="M0,0 Q-14,-14 -18,-22 Q-6,-10 0,0Z"/>
                  <path d="M0,0 Q14,-14 18,-22 Q6,-10 0,0Z"/>
                  <path d="M0,0 Q18,-6 25,-3 Q14,0 0,0Z"/>
                </g>
              </g>
            ))}
            <rect x="0" y="220" width="1440" height="40" fill="url(#bldFront2)" opacity="0.9"/>
          </svg>
        </div>

        <div className="absolute bottom-0 left-0 right-0 h-20 pointer-events-none" style={{ background: 'linear-gradient(to bottom, transparent 0%, #08131a 100%)' }} />
      </div>

      {/* Overlays */}
      <div className="absolute inset-0 grid-bg opacity-15 pointer-events-none" aria-hidden />
      <div className="absolute inset-0 scanlines pointer-events-none" aria-hidden />
      <NeonParticles />

      {/* Content */}
      <div className="relative z-10 w-full max-w-5xl mx-auto px-4 sm:px-6 text-center">
        {/* Eyebrow */}
        <div className="mb-5 flex items-center justify-center gap-3">
          <span className="live-dot" aria-hidden />
          <span className="font-mono text-[0.6rem] sm:text-[0.65rem] tracking-[0.35em] uppercase text-neon-pink">
            {t('hero.eyebrow')}
          </span>
        </div>

        {/* Breaking tag */}
        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-neon-pink/30 bg-neon-pink/8 px-4 py-1.5">
          <span className="font-mono text-[0.58rem] tracking-[0.3em] uppercase text-neon-pink">
            {t('hero.breakingTag')}
          </span>
        </div>

        {/* Title */}
        <h1
          ref={titleRef}
          className="font-display text-6xl sm:text-8xl md:text-9xl lg:text-[10rem] xl:text-[11rem] leading-none tracking-[0.04em] mb-3"
          aria-label="GTA VI"
        >
          {titleChars.map((char, i) => (
            <span key={i} className="stagger-letter neon-text-yellow" aria-hidden>
              {char === ' ' ? ' ' : char}
            </span>
          ))}
        </h1>

        <p className="font-display text-lg sm:text-2xl md:text-3xl tracking-[0.18em] uppercase text-neon-pink mb-5">
          {t('hero.subtitle')}
        </p>

        <p className="max-w-lg mx-auto text-ink-muted text-sm sm:text-base leading-relaxed mb-8">
          {t('hero.lead')}
        </p>

        {/* CTAs — community-focused */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mb-10">
          <a href={`/${locale}/${forumPath(locale)}`} className="btn-neon w-full sm:w-auto">
            💬 {t('nav.forum')}
          </a>
          <a href={`/${locale}/${theoriesPath(locale)}`} className="btn-ghost w-full sm:w-auto">
            🔍 {t('nav.theories')}
          </a>
          <a href={`/${locale}/auth/register`} className="btn-ghost w-full sm:w-auto border-neon-yellow/40 hover:bg-neon-yellow/10 hover:text-neon-yellow">
            ⚡ {t('nav.signUp')}
          </a>
        </div>

        {/* Countdown */}
        <div>
          <Countdown />
        </div>
      </div>

      <div className="absolute bottom-0 left-0 right-0 h-28 pointer-events-none" style={{ background: 'linear-gradient(to bottom, transparent, #08131a)' }} aria-hidden />
    </section>
  );
}
