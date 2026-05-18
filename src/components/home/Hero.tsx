'use client';

import { useEffect, useRef } from 'react';
import { useTranslations } from 'next-intl';
import type { Locale } from '@/types';
import Countdown from './Countdown';
import NeonParticles from '@/components/common/NeonParticles';

const NEWS_PATH: Record<Locale, string> = {
  tr: '/tr/haberler', es: '/es/noticias', de: '/de/nachrichten',
};
const GUIDES_PATH: Record<Locale, string> = {
  tr: '/tr/rehber', es: '/es/guia', de: '/de/leitfaden',
};

export default function Hero({ locale }: { locale: Locale }) {
  const t = useTranslations();
  const heroRef = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const skylineRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const hero = heroRef.current;
    const skyline = skylineRef.current;
    if (!hero) return;
    const onScroll = () => {
      const y = window.scrollY;
      hero.style.setProperty('--parallax-y', `${y * 0.1}px`);
      if (skyline) {
        // Layered parallax — foreground moves more than background
        skyline.style.setProperty('--sky-back', `${y * 0.04}px`);
        skyline.style.setProperty('--sky-mid', `${y * 0.08}px`);
        skyline.style.setProperty('--sky-front', `${y * 0.14}px`);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const title = titleRef.current;
    if (!title) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    title.querySelectorAll<HTMLSpanElement>('.stagger-letter').forEach((el, i) => {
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
      {/* Sky gradient background */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: 'linear-gradient(180deg, #030810 0%, #07121e 30%, #0c1e2e 55%, #1a2a3a 72%, #2a1a1a 85%, #1f0e0e 100%)',
          transform: 'translateY(var(--parallax-y, 0px))',
        }}
        aria-hidden
      />

      {/* Stars layer */}
      <div className="absolute inset-0 pointer-events-none" aria-hidden>
        {[...Array(60)].map((_, i) => (
          <div
            key={i}
            className="absolute rounded-full bg-white"
            style={{
              width: i % 5 === 0 ? '2px' : '1px',
              height: i % 5 === 0 ? '2px' : '1px',
              top: `${(i * 37 + 13) % 65}%`,
              left: `${(i * 53 + 7) % 100}%`,
              opacity: 0.1 + (i % 4) * 0.08,
            }}
          />
        ))}
      </div>

      {/* Sunset glow on horizon */}
      <div
        className="absolute pointer-events-none"
        style={{
          bottom: '32%',
          left: '50%',
          transform: 'translateX(-50%)',
          width: '900px',
          height: '180px',
          background: 'radial-gradient(ellipse at 50% 100%, rgba(255,120,60,0.22) 0%, rgba(255,80,40,0.12) 40%, transparent 75%)',
          filter: 'blur(18px)',
        }}
        aria-hidden
      />

      {/* Ocean / water base */}
      <div
        className="absolute bottom-0 left-0 right-0 pointer-events-none"
        style={{
          height: '28%',
          background: 'linear-gradient(180deg, rgba(8,30,50,0.0) 0%, rgba(5,18,32,0.85) 30%, rgba(4,12,22,1) 100%)',
        }}
        aria-hidden
      />

      {/* Water reflection shimmer */}
      <div
        className="absolute bottom-0 left-0 right-0 pointer-events-none"
        style={{
          height: '22%',
          background: 'repeating-linear-gradient(0deg, transparent 0px, transparent 3px, rgba(255,125,80,0.018) 4px, transparent 5px)',
          maskImage: 'linear-gradient(to top, rgba(0,0,0,0.6) 0%, transparent 100%)',
          WebkitMaskImage: 'linear-gradient(to top, rgba(0,0,0,0.6) 0%, transparent 100%)',
        }}
        aria-hidden
      />

      {/* === CITY SKYLINE (layered) === */}
      <div ref={skylineRef} className="absolute bottom-0 left-0 right-0 pointer-events-none" aria-hidden>

        {/* LAYER 1: Distant background skyscrapers */}
        <div style={{ transform: 'translateY(var(--sky-back, 0px))' }}>
          <svg viewBox="0 0 1440 480" preserveAspectRatio="xMidYMax slice" className="w-full" style={{ height: '75vh', maxHeight: '560px' }}>
            <defs>
              <linearGradient id="bldBack" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#162232" stopOpacity="0.9" />
                <stop offset="100%" stopColor="#0d1c28" stopOpacity="1" />
              </linearGradient>
              <linearGradient id="winGlow" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#ffd37a" stopOpacity="0.7" />
                <stop offset="100%" stopColor="#ff7d66" stopOpacity="0.3" />
              </linearGradient>
              {/* Neon glow filter */}
              <filter id="neon" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="3" result="blur" />
                <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
              </filter>
            </defs>

            {/* Distant mountain-like skyscrapers */}
            <path d="
              M0,480 L0,360
              L30,360 L30,310 L45,310 L45,280 L55,280 L55,260 L65,260 L65,250 L75,250 L75,260 L85,260 L85,310 L100,310
              L100,290 L115,290 L115,240 L125,240 L125,210 L135,210 L135,195 L145,195 L145,210 L155,210 L155,240 L165,240 L165,290
              L180,290 L180,270 L195,270 L195,230 L210,230 L210,200 L225,200 L225,175 L235,175 L235,155 L245,155 L245,145 L255,145 L255,155 L265,155 L265,175 L275,175 L275,200 L285,200 L285,230 L295,230 L295,270
              L310,270 L310,240 L325,240 L325,195 L340,195 L340,160 L355,160 L355,130 L365,130 L365,110 L375,110 L375,95 L385,95 L385,80 L395,80 L395,70 L405,70 L405,80 L415,80 L415,95 L425,95 L425,110 L435,110 L435,130 L445,130 L445,160 L455,160 L455,195 L470,195 L470,240
              L485,240 L485,210 L500,210 L500,180 L515,180 L515,155 L530,155 L530,135 L545,135 L545,120 L555,120 L555,105 L565,105 L565,90 L580,90 L580,75 L595,75 L595,60 L610,60 L610,45 L620,45 L620,35 L630,35 L630,45 L640,45 L640,60 L650,60 L650,75 L665,75 L665,90 L680,90 L680,105 L690,105 L690,120 L700,120 L700,135 L715,135 L715,155 L730,155 L730,180 L745,180 L745,210 L760,210
              L775,210 L775,175 L790,175 L790,140 L805,140 L805,110 L820,110 L820,85 L835,85 L835,65 L850,65 L850,50 L860,50 L860,38 L870,38 L870,30 L880,30 L880,38 L890,38 L890,50 L900,50 L900,65 L915,65 L915,85 L930,85 L930,110 L945,110 L945,140 L960,140 L960,175 L975,175
              L990,175 L990,145 L1005,145 L1005,115 L1020,115 L1020,90 L1035,90 L1035,70 L1050,70 L1050,55 L1060,55 L1060,42 L1070,42 L1070,55 L1080,55 L1080,70 L1095,70 L1095,90 L1110,90 L1110,115 L1125,115 L1125,145 L1140,145 L1140,175
              L1155,175 L1155,200 L1170,200 L1170,230 L1185,230 L1185,260 L1200,260 L1200,290 L1215,290
              L1230,290 L1230,270 L1245,270 L1245,250 L1260,250 L1260,240 L1270,240 L1270,250 L1280,250 L1280,270 L1295,270 L1295,310
              L1310,310 L1310,330 L1330,330 L1330,360 L1360,360 L1360,390 L1440,390 L1440,480 Z
            " fill="url(#bldBack)" />

            {/* Window lights on background buildings */}
            <g opacity="0.35" fill="#ffd37a">
              {[85,130,180,230,285,330,395,450,510,570,625,690,750,815,875,935,995,1060,1115].map((x, i) => (
                <g key={i}>
                  <rect x={x-2} y={140 + (i%3)*20} width="4" height="5" rx="1" opacity={0.6 + (i%2)*0.3}/>
                  <rect x={x+8} y={155 + (i%2)*15} width="4" height="5" rx="1" opacity={0.4 + (i%3)*0.2}/>
                  <rect x={x-2} y={180 + (i%4)*10} width="4" height="5" rx="1" opacity={0.5}/>
                  <rect x={x+8} y={200 + (i%3)*8} width="4" height="5" rx="1" opacity={0.7}/>
                </g>
              ))}
            </g>
          </svg>
        </div>

        {/* LAYER 2: Mid-ground — Art Deco buildings */}
        <div className="absolute bottom-0 left-0 right-0" style={{ transform: 'translateY(var(--sky-mid, 0px))' }}>
          <svg viewBox="0 0 1440 400" preserveAspectRatio="xMidYMax slice" className="w-full" style={{ height: '68vh', maxHeight: '500px' }}>
            <defs>
              <linearGradient id="bldMid" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#1e3246" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#0f1e2c" stopOpacity="1" />
              </linearGradient>
              <linearGradient id="bldMidB" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#251830" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#130e1c" stopOpacity="1" />
              </linearGradient>
              <filter id="glow2">
                <feGaussianBlur stdDeviation="2.5" result="blur"/>
                <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
              </filter>
            </defs>

            {/* Mid-ground buildings with art deco tops */}
            <path d="
              M0,400 L0,300
              L20,300 L20,270 L30,270 L30,255 L35,255 L35,248 L40,248 L40,255 L45,255 L45,270 L60,270 L60,300

              L65,300 L65,260 L75,260 L75,230 L80,230 L80,215 L85,215 L85,205 L90,205 L90,215 L95,215 L95,230 L100,230 L100,260 L115,260 L115,300

              L120,300 L120,250 L125,250 L125,225 L128,225 L128,210 L132,210 L132,200 L136,200 L136,195 L140,195 L140,200 L144,200 L144,210 L148,210 L148,225 L152,225 L152,250 L165,250 L165,300

              L170,300 L170,240 L180,240 L180,210 L185,210 L185,190 L190,190 L190,175 L193,175 L193,165 L197,165 L197,160 L200,160 L200,155 L203,155 L203,160 L207,160 L207,165 L210,165 L210,175 L215,175 L215,190 L220,190 L220,210 L230,210 L230,240 L245,240 L245,300

              L250,300 L250,260 L260,260 L260,235 L265,235 L265,215 L270,215 L270,200 L280,200 L280,215 L285,215 L285,235 L290,235 L290,260 L305,260 L305,300

              L310,300 L310,250 L315,250 L315,220 L320,220 L320,200 L325,200 L325,185 L328,185 L328,175 L332,175 L332,168 L336,168 L336,162 L340,162 L340,158 L344,158 L344,162 L348,162 L348,168 L352,168 L352,175 L356,175 L356,185 L360,185 L360,200 L365,200 L365,220 L370,220 L370,250 L385,250 L385,300

              L392,300 L392,240 L400,240 L400,215 L408,215 L408,195 L416,195 L416,178 L420,178 L420,165 L424,165 L424,155 L428,155 L428,145 L432,145 L432,138 L436,138 L436,132 L440,132 L440,138 L444,138 L444,145 L448,145 L448,155 L452,155 L452,165 L456,165 L456,178 L460,178 L460,195 L468,195 L468,215 L476,215 L476,240 L488,240 L488,300

              L495,300 L495,265 L505,265 L505,240 L515,240 L515,220 L525,220 L525,205 L530,205 L530,192 L535,192 L535,185 L540,185 L540,192 L545,192 L545,205 L550,205 L550,220 L560,220 L560,240 L570,240 L570,265 L585,265 L585,300

              L590,300 L590,255 L598,255 L598,230 L606,230 L606,208 L614,208 L614,190 L618,190 L618,178 L622,178 L622,168 L626,168 L626,160 L630,160 L630,154 L634,154 L634,148 L638,148 L638,142 L642,142 L642,148 L646,148 L646,154 L650,154 L650,160 L654,160 L654,168 L658,168 L658,178 L662,178 L662,190 L666,190 L666,208 L674,208 L674,230 L682,230 L682,255 L695,255 L695,300

              L702,300 L702,268 L712,268 L712,244 L722,244 L722,224 L732,224 L732,210 L738,210 L738,198 L744,198 L744,190 L748,190 L748,182 L752,182 L752,175 L756,175 L756,182 L760,182 L760,190 L764,190 L764,198 L768,198 L768,210 L774,210 L774,224 L784,224 L784,244 L794,244 L794,268 L808,268 L808,300

              L815,300 L815,260 L825,260 L825,238 L832,238 L832,218 L838,218 L838,202 L844,202 L844,188 L848,188 L848,178 L852,178 L852,168 L856,168 L856,160 L860,160 L860,154 L864,154 L864,160 L868,160 L868,168 L872,168 L872,178 L876,178 L876,188 L880,188 L880,202 L886,202 L886,218 L892,218 L892,238 L902,238 L902,260 L915,260 L915,300

              L920,300 L920,265 L928,265 L928,240 L936,240 L936,220 L944,220 L944,204 L950,204 L950,192 L954,192 L954,182 L958,182 L958,192 L962,192 L962,204 L968,204 L968,220 L976,220 L976,240 L984,240 L984,265 L998,265 L998,300

              L1005,300 L1005,270 L1015,270 L1015,248 L1025,248 L1025,228 L1035,228 L1035,212 L1040,212 L1040,200 L1045,200 L1045,190 L1050,190 L1050,182 L1055,182 L1055,190 L1060,190 L1060,200 L1065,200 L1065,212 L1070,212 L1070,228 L1080,228 L1080,248 L1090,248 L1090,270 L1105,270 L1105,300

              L1110,300 L1110,260 L1120,260 L1120,240 L1128,240 L1128,222 L1136,222 L1136,208 L1142,208 L1142,196 L1147,196 L1147,185 L1152,185 L1152,196 L1157,196 L1157,208 L1162,208 L1162,222 L1170,222 L1170,240 L1178,240 L1178,260 L1192,260 L1192,300

              L1200,300 L1200,280 L1210,280 L1210,265 L1218,265 L1218,250 L1226,250 L1226,238 L1232,238 L1232,228 L1238,228 L1238,218 L1244,218 L1244,228 L1250,228 L1250,238 L1256,238 L1256,250 L1264,250 L1264,265 L1272,265 L1272,280 L1285,280 L1285,300

              L1295,300 L1295,285 L1305,285 L1305,272 L1315,272 L1315,262 L1325,262 L1325,272 L1335,272 L1335,285 L1350,285 L1350,300

              L1360,300 L1360,320 L1440,320 L1440,400 Z
            " fill="url(#bldMid)" />

            {/* Art deco spire accents */}
            <g fill="#5df2ff" opacity="0.25" filter="url(#glow2)">
              <polygon points="200,155 203,145 206,155" />
              <polygon points="340,158 343,148 346,158" />
              <polygon points="440,132 443,120 446,132" />
              <polygon points="630,154 633,142 636,154" />
              <polygon points="752,175 755,163 758,175" />
              <polygon points="860,154 863,142 866,154" />
              <polygon points="1050,182 1053,170 1056,182" />
              <polygon points="1152,185 1155,173 1158,185" />
            </g>

            {/* Mid-building window lights */}
            <g opacity="0.55">
              {/* Warm yellow windows */}
              {[100,175,250,340,430,530,622,720,815,910,1000,1090,1175].map((x, i) => (
                <g key={i}>
                  <rect x={x-1} y={195 + (i%3)*18} width="5" height="7" rx="1" fill="#ffd37a" opacity={0.5 + (i%3)*0.2}/>
                  <rect x={x+12} y={210 + (i%2)*12} width="5" height="7" rx="1" fill="#ffd37a" opacity={0.4}/>
                  <rect x={x-1} y={235 + (i%4)*8} width="5" height="7" rx="1" fill="#ff9060" opacity={0.45}/>
                  <rect x={x+12} y={250 + (i%3)*6} width="5" height="7" rx="1" fill="#ffd37a" opacity={0.6}/>
                </g>
              ))}
              {/* Cyan accent windows */}
              {[140,230,380,500,640,755,855,960,1055,1150,1235].map((x, i) => (
                <rect key={i} x={x} y={165 + (i%4)*22} width="4" height="6" rx="1" fill="#5df2ff" opacity={0.3 + (i%2)*0.2}/>
              ))}
            </g>

            {/* Rooftop neon signs */}
            <g filter="url(#glow2)" opacity="0.5">
              <rect x="195" y="151" width="12" height="3" rx="1" fill="#ff7d66"/>
              <rect x="437" y="129" width="10" height="3" rx="1" fill="#5df2ff"/>
              <rect x="628" y="150" width="12" height="3" rx="1" fill="#ffd37a"/>
              <rect x="750" y="172" width="10" height="3" rx="1" fill="#ff7d66"/>
              <rect x="858" y="150" width="12" height="3" rx="1" fill="#5df2ff"/>
              <rect x="1048" y="178" width="10" height="3" rx="1" fill="#ffd37a"/>
            </g>
          </svg>
        </div>

        {/* LAYER 3: Foreground — Low buildings, palm trees, waterfront */}
        <div className="absolute bottom-0 left-0 right-0" style={{ transform: 'translateY(var(--sky-front, 0px))' }}>
          <svg viewBox="0 0 1440 280" preserveAspectRatio="xMidYMax slice" className="w-full" style={{ height: '52vh', maxHeight: '380px' }}>
            <defs>
              <linearGradient id="bldFront" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0a1f30" stopOpacity="1" />
                <stop offset="100%" stopColor="#050e18" stopOpacity="1" />
              </linearGradient>
              <linearGradient id="palmGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0d2818" />
                <stop offset="100%" stopColor="#051008" />
              </linearGradient>
              <linearGradient id="waterReflect" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#ff7d66" stopOpacity="0.12"/>
                <stop offset="50%" stopColor="#5df2ff" stopOpacity="0.06"/>
                <stop offset="100%" stopColor="#000000" stopOpacity="0"/>
              </linearGradient>
              <filter id="glow3">
                <feGaussianBlur stdDeviation="2" result="b"/>
                <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
              </filter>
            </defs>

            {/* Foreground low-rise buildings */}
            <path d="
              M0,280 L0,210
              L25,210 L25,195 L35,195 L35,185 L45,185 L45,195 L60,195 L60,210

              L65,210 L65,190 L80,190 L80,175 L90,175 L90,165 L100,165 L100,155 L108,155 L108,148 L115,148 L115,155 L122,155 L122,165 L130,165 L130,175 L140,175 L140,190 L155,190 L155,210

              L165,210 L165,195 L178,195 L178,180 L188,180 L188,168 L198,168 L198,160 L205,160 L205,153 L210,153 L210,148 L215,148 L215,153 L220,153 L220,160 L228,160 L228,168 L238,168 L238,180 L248,180 L248,195 L262,195 L262,210

              L270,210 L270,188 L282,188 L282,172 L294,172 L294,160 L302,160 L302,150 L310,150 L310,142 L316,142 L316,136 L322,136 L322,142 L328,142 L328,150 L336,150 L336,160 L344,160 L344,172 L356,172 L356,188 L372,188 L372,210

              L382,210 L382,200 L395,200 L395,185 L408,185 L408,172 L418,172 L418,162 L426,162 L426,153 L432,153 L432,145 L438,145 L438,138 L444,138 L444,145 L450,145 L450,153 L456,153 L456,162 L464,162 L464,172 L474,172 L474,185 L487,185 L487,200 L502,200 L502,210

              L515,210 L515,195 L528,195 L528,178 L540,178 L540,168 L548,168 L548,158 L556,158 L556,150 L562,150 L562,142 L568,142 L568,136 L574,136 L574,142 L580,142 L580,150 L586,150 L586,158 L594,158 L594,168 L602,168 L602,178 L614,178 L614,195 L628,195 L628,210

              L638,210 L638,190 L650,190 L650,175 L662,175 L662,162 L672,162 L672,152 L680,152 L680,143 L687,143 L687,136 L694,136 L694,130 L700,130 L700,136 L706,136 L706,143 L713,143 L713,152 L720,152 L720,162 L730,162 L730,175 L742,175 L742,190 L755,190 L755,210

              L768,210 L768,195 L780,195 L780,180 L792,180 L792,168 L802,168 L802,158 L810,158 L810,150 L816,150 L816,143 L822,143 L822,137 L828,137 L828,143 L834,143 L834,150 L840,150 L840,158 L848,158 L848,168 L858,168 L858,180 L870,180 L870,195 L885,195 L885,210

              L895,210 L895,198 L907,198 L907,182 L919,182 L919,170 L928,170 L928,160 L936,160 L936,152 L942,152 L942,145 L948,145 L948,138 L954,138 L954,145 L960,145 L960,152 L966,152 L966,160 L974,160 L974,170 L984,170 L984,182 L996,182 L996,198 L1010,198 L1010,210

              L1022,210 L1022,196 L1034,196 L1034,180 L1046,180 L1046,168 L1055,168 L1055,158 L1063,158 L1063,150 L1070,150 L1070,143 L1076,143 L1076,137 L1082,137 L1082,143 L1088,143 L1088,150 L1095,150 L1095,158 L1103,158 L1103,168 L1112,168 L1112,180 L1124,180 L1124,196 L1138,196 L1138,210

              L1148,210 L1148,200 L1160,200 L1160,188 L1172,188 L1172,178 L1180,178 L1180,168 L1188,168 L1188,160 L1194,160 L1194,153 L1200,153 L1200,160 L1206,160 L1206,168 L1214,168 L1214,178 L1222,178 L1222,188 L1234,188 L1234,200 L1248,200 L1248,210

              L1258,210 L1258,220 L1275,220 L1275,215 L1290,215 L1290,220 L1310,220 L1310,215 L1330,215 L1330,220 L1360,220 L1360,230 L1440,230 L1440,280 Z
            " fill="url(#bldFront)" />

            {/* Foreground window lights */}
            <g opacity="0.7">
              {[80,165,230,335,432,560,665,760,855,955,1055,1160,1220].map((x, i) => (
                <g key={i}>
                  <rect x={x+2} y={155 + (i%3)*14} width="6" height="8" rx="1.5" fill="#ffd37a" opacity={0.55 + (i%2)*0.25}/>
                  <rect x={x+16} y={168 + (i%2)*10} width="6" height="8" rx="1.5" fill="#ff9060" opacity={0.4}/>
                  <rect x={x+2} y={188 + (i%3)*6} width="6" height="8" rx="1.5" fill="#ffd37a" opacity={0.65}/>
                </g>
              ))}
            </g>

            {/* Neon hotel signs on foreground buildings */}
            <g filter="url(#glow3)">
              <text x="98" y="147" fontSize="6" fill="#ff7d66" opacity="0.7" fontFamily="monospace">HOTEL</text>
              <text x="308" y="134" fontSize="6" fill="#5df2ff" opacity="0.7" fontFamily="monospace">VERSACE</text>
              <text x="438" y="130" fontSize="6" fill="#ffd37a" opacity="0.7" fontFamily="monospace">CASINO</text>
              <text x="692" y="128" fontSize="6" fill="#ff7d66" opacity="0.7" fontFamily="monospace">VICE</text>
              <text x="826" y="130" fontSize="6" fill="#5df2ff" opacity="0.7" fontFamily="monospace">OCEAN</text>
              <text x="948" y="130" fontSize="6" fill="#ffd37a" opacity="0.7" fontFamily="monospace">PLAZA</text>
              <text x="1072" y="132" fontSize="6" fill="#ff7d66" opacity="0.7" fontFamily="monospace">BAR</text>
            </g>

            {/* PALM TREES */}
            {/* Palm tree helper: trunk + fronds */}
            {[
              { x: 40, h: 60, s: 1 },
              { x: 185, h: 72, s: 0.9 },
              { x: 475, h: 65, s: 1.05 },
              { x: 620, h: 78, s: 0.95 },
              { x: 760, h: 68, s: 1 },
              { x: 880, h: 74, s: 0.9 },
              { x: 1020, h: 70, s: 1.05 },
              { x: 1145, h: 66, s: 0.95 },
              { x: 1300, h: 75, s: 1 },
              { x: 1400, h: 62, s: 0.9 },
            ].map(({ x, h, s }, i) => (
              <g key={i} transform={`translate(${x}, ${230}) scale(${s})`} opacity="0.85">
                {/* Trunk — slightly curved */}
                <path d={`M0,0 Q${2 + (i%2)*3},${-h*0.4} ${4},${-h}`} stroke="#0d2818" strokeWidth="3.5" fill="none" strokeLinecap="round"/>
                {/* Fronds */}
                <g transform={`translate(4, ${-h})`} fill="#0d2818" opacity="0.9">
                  <path d="M0,0 Q-22,-8 -30,-5 Q-18,-2 0,0Z" />
                  <path d="M0,0 Q-18,-18 -22,-28 Q-8,-14 0,0Z" />
                  <path d="M0,0 Q-8,-24 -5,-35 Q2,-20 0,0Z" />
                  <path d="M0,0 Q6,-24 8,-35 Q10,-20 0,0Z" />
                  <path d="M0,0 Q18,-18 24,-28 Q10,-14 0,0Z" />
                  <path d="M0,0 Q22,-8 30,-4 Q18,0 0,0Z" />
                  <path d="M0,0 Q12,-20 18,-28 Q6,-12 0,0Z" />
                  <path d="M0,0 Q-12,-20 -18,-28 Q-6,-12 0,0Z" />
                </g>
              </g>
            ))}

            {/* Water surface with reflections */}
            <rect x="0" y="232" width="1440" height="48" fill="url(#waterReflect)"/>

            {/* Reflection ripples */}
            <g opacity="0.15" stroke="#5df2ff" strokeWidth="0.5" fill="none">
              <ellipse cx="200" cy="248" rx="60" ry="4"/>
              <ellipse cx="500" cy="252" rx="80" ry="5"/>
              <ellipse cx="800" cy="246" rx="70" ry="4"/>
              <ellipse cx="1100" cy="250" rx="90" ry="5"/>
              <ellipse cx="1350" cy="247" rx="50" ry="3"/>
            </g>

            {/* Road / waterfront promenade */}
            <rect x="0" y="230" width="1440" height="8" fill="#0a1520" opacity="0.9"/>
            <g opacity="0.35" fill="#ffd37a">
              {[60,180,300,420,540,660,780,900,1020,1140,1260,1380].map((x, i) => (
                <rect key={i} x={x} y="232" width="40" height="2" rx="1"/>
              ))}
            </g>
          </svg>
        </div>

        {/* Bottom fade to match page background */}
        <div
          className="absolute bottom-0 left-0 right-0 h-24 pointer-events-none"
          style={{ background: 'linear-gradient(to bottom, transparent 0%, #08131a 100%)' }}
        />
      </div>

      {/* Grid overlay */}
      <div className="absolute inset-0 grid-bg opacity-20 pointer-events-none" aria-hidden />
      <div className="absolute inset-0 scanlines pointer-events-none" aria-hidden />

      {/* Particles */}
      <NeonParticles />

      {/* Content */}
      <div className="relative z-10 w-full max-w-5xl mx-auto px-4 sm:px-6 text-center">
        <div className="mb-6 flex items-center justify-center gap-3 reveal">
          <span className="live-dot" aria-hidden />
          <span className="font-mono text-[0.65rem] tracking-[0.35em] uppercase text-neon-pink">
            {t('hero.eyebrow')}
          </span>
        </div>

        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-neon-pink/30 bg-neon-pink/8 px-4 py-1.5 reveal">
          <span className="font-mono text-[0.6rem] tracking-[0.3em] uppercase text-neon-pink">
            {t('hero.breakingTag')}
          </span>
        </div>

        <h1
          ref={titleRef}
          className="font-display text-7xl sm:text-8xl md:text-9xl lg:text-[10rem] xl:text-[12rem] leading-none tracking-[0.04em] mb-4"
          aria-label={t('hero.title')}
        >
          {titleChars.map((char, i) => (
            <span key={i} className="stagger-letter neon-text-yellow" aria-hidden>
              {char}
            </span>
          ))}
        </h1>

        <p className="font-display text-xl sm:text-2xl md:text-3xl tracking-[0.2em] uppercase text-neon-pink mb-6 reveal animate-flicker">
          {t('hero.subtitle')}
        </p>

        <p className="max-w-xl mx-auto text-ink-muted text-base sm:text-lg leading-relaxed mb-10 reveal">
          {t('hero.lead')}
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-14 reveal">
          <a href={NEWS_PATH[locale]} className="btn-neon">{t('hero.ctaPrimary')}</a>
          <a href={GUIDES_PATH[locale]} className="btn-ghost">{t('hero.ctaSecondary')}</a>
        </div>

        <div className="reveal">
          <Countdown />
        </div>
      </div>

      <div
        className="absolute bottom-0 left-0 right-0 h-32 pointer-events-none"
        style={{ background: 'linear-gradient(to bottom, transparent, #08131a)' }}
        aria-hidden
      />
    </section>
  );
}
