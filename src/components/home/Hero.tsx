'use client';

import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { forumPath, theoriesPath } from '@/lib/paths';
import { createClient } from '@/lib/supabase/client';
import type { Locale } from '@/types';
import Countdown from './Countdown';
import NeonParticles from '@/components/common/NeonParticles';

export default function Hero({ locale }: { locale: Locale }) {
  const t = useTranslations();
  const heroRef = useRef<HTMLElement>(null);
  const skylineRef = useRef<HTMLDivElement>(null);
  const [authed, setAuthed] = useState<boolean | null>(null);

  useEffect(() => {
    createClient().auth.getSession().then(({ data: { session } }) => {
      setAuthed(!!session);
    });
  }, []);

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
        hero.style.setProperty('--parallax-y', `${y * 0.06}px`);
        if (skyline) {
          skyline.style.setProperty('--sky-back', `${y * 0.025}px`);
          skyline.style.setProperty('--sky-mid',  `${y * 0.055}px`);
          skyline.style.setProperty('--sky-front', `${y * 0.1}px`);
        }
        ticking = false;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const el = document.querySelector<HTMLHeadingElement>('#hero-title');
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el.querySelectorAll<HTMLSpanElement>('.stagger-letter').forEach(s => {
        s.style.opacity = '1'; s.style.transform = 'none';
      });
      return;
    }
    el.querySelectorAll<HTMLSpanElement>('.stagger-letter').forEach((s, i) => {
      setTimeout(() => {
        s.style.transition = 'opacity 0.5s ease, transform 0.65s cubic-bezier(0.22,1,0.36,1)';
        s.style.opacity = '1'; s.style.transform = 'none';
      }, 80 + i * 55);
    });
  }, []);

  return (
    <section
      ref={heroRef}
      className="relative flex flex-col items-center justify-center overflow-hidden"
      style={{ minHeight: '115vh', paddingTop: '4rem' }}
      aria-label="GTA VI Community Hub"
    >
      {/* ── Miami Sunset Sky ───────────────────────────────────────────── */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: `
            linear-gradient(180deg,
              #010205 0%,
              #040618 10%,
              #0a0824 20%,
              #180730 30%,
              #380842 40%,
              #720a50 50%,
              #d02040 58%,
              #f04010 65%,
              #ff7010 71%,
              #e05008 77%,
              #802010 83%,
              #280808 89%,
              #0a0610 95%,
              #050410 100%
            )
          `,
          transform: 'translateY(var(--parallax-y, 0px))',
          willChange: 'transform',
        }}
        aria-hidden
      />

      {/* Stars (upper zone only) */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: `
            radial-gradient(1px 1px at 8%  4%, rgba(255,255,255,0.5)  0%, transparent 100%),
            radial-gradient(1px 1px at 18% 9%, rgba(255,255,255,0.35) 0%, transparent 100%),
            radial-gradient(2px 2px at 27% 6%, rgba(255,255,255,0.45) 0%, transparent 100%),
            radial-gradient(1px 1px at 36% 3%, rgba(255,255,255,0.3)  0%, transparent 100%),
            radial-gradient(1px 1px at 51% 7%, rgba(255,255,255,0.4)  0%, transparent 100%),
            radial-gradient(2px 2px at 64% 4%, rgba(255,255,255,0.5)  0%, transparent 100%),
            radial-gradient(1px 1px at 74% 8%, rgba(255,255,255,0.35) 0%, transparent 100%),
            radial-gradient(1px 1px at 82% 5%, rgba(255,255,255,0.45) 0%, transparent 100%),
            radial-gradient(2px 2px at 91% 9%, rgba(255,255,255,0.3)  0%, transparent 100%),
            radial-gradient(1px 1px at 12% 15%,rgba(255,255,255,0.2)  0%, transparent 100%),
            radial-gradient(1px 1px at 44% 18%,rgba(255,255,255,0.25) 0%, transparent 100%),
            radial-gradient(1px 1px at 67% 13%,rgba(255,255,255,0.2)  0%, transparent 100%),
            radial-gradient(1px 1px at 88% 16%,rgba(255,255,255,0.28) 0%, transparent 100%)
          `,
          maskImage: 'linear-gradient(to bottom, black 0%, black 30%, transparent 55%)',
          WebkitMaskImage: 'linear-gradient(to bottom, black 0%, black 30%, transparent 55%)',
        }}
        aria-hidden
      />

      {/* Sun disc */}
      <div
        className="absolute pointer-events-none"
        style={{
          bottom: '32%', left: '50%', transform: 'translateX(-50%)',
          width: '160px', height: '160px',
          background: 'radial-gradient(circle, rgba(255,220,80,0.9) 0%, rgba(255,140,20,0.7) 35%, rgba(255,60,0,0.3) 65%, transparent 80%)',
          filter: 'blur(6px)',
          borderRadius: '50%',
        }}
        aria-hidden
      />
      {/* Sun corona / rays */}
      <div
        className="absolute pointer-events-none"
        style={{
          bottom: '28%', left: '50%', transform: 'translateX(-50%)',
          width: '1100px', height: '280px',
          background: 'radial-gradient(ellipse at 50% 100%, rgba(255,180,0,0.65) 0%, rgba(255,80,20,0.4) 25%, rgba(220,20,80,0.2) 55%, transparent 80%)',
          filter: 'blur(20px)',
        }}
        aria-hidden
      />
      {/* Magenta horizon spread */}
      <div
        className="absolute pointer-events-none"
        style={{
          bottom: '24%', left: '50%', transform: 'translateX(-50%)',
          width: '1440px', height: '150px',
          background: 'radial-gradient(ellipse at 50% 100%, rgba(255,0,120,0.3) 0%, rgba(180,0,80,0.1) 50%, transparent 70%)',
          filter: 'blur(35px)',
        }}
        aria-hidden
      />
      {/* Light ray streaks */}
      <div
        className="absolute pointer-events-none"
        style={{
          bottom: '30%', left: '50%', transform: 'translateX(-50%) rotate(-12deg)',
          width: '3px', height: '35%',
          background: 'linear-gradient(to top, rgba(255,200,50,0.4), transparent)',
          filter: 'blur(2px)',
        }}
        aria-hidden
      />
      <div
        className="absolute pointer-events-none"
        style={{
          bottom: '30%', left: '50%', transform: 'translateX(-50%) rotate(12deg)',
          width: '3px', height: '35%',
          background: 'linear-gradient(to top, rgba(255,200,50,0.4), transparent)',
          filter: 'blur(2px)',
        }}
        aria-hidden
      />

      {/* ── City Skyline ────────────────────────────────────────────────── */}
      <div ref={skylineRef} className="absolute bottom-0 left-0 right-0 pointer-events-none" aria-hidden>

        {/* BACK layer — distant Art Deco towers */}
        <div style={{ transform: 'translateY(var(--sky-back, 0px))', willChange: 'transform' }}>
          <svg viewBox="0 0 1440 560" preserveAspectRatio="xMidYMax slice" className="w-full"
            style={{ height: '80vh', maxHeight: '640px' }}>
            <defs>
              <linearGradient id="skyBack" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#1a0828" stopOpacity="0.7" />
                <stop offset="60%" stopColor="#250c30" stopOpacity="0.85" />
                <stop offset="100%" stopColor="#0d0818" stopOpacity="1" />
              </linearGradient>
            </defs>
            {/* Stepped Art Deco towers (back) */}
            <path d="
              M0,560 L0,420
              L40,420 L40,380 L55,380 L55,350 L65,350 L65,300 L75,300 L75,270 L85,270 L85,240 L88,240 L88,220 L92,220 L92,200 L95,200 L95,190 L98,190 L98,200 L101,200 L101,220 L105,220 L105,240 L108,240 L108,270 L115,270 L115,300 L125,300 L125,350 L135,350 L135,380 L150,380 L150,420
              L180,420 L180,380 L200,380 L200,340 L215,340 L215,300 L230,300 L230,260 L242,260 L242,230 L250,230 L250,205 L255,205 L255,188 L260,188 L260,178 L265,178 L265,188 L270,188 L270,205 L275,205 L275,230 L283,230 L283,260 L295,260 L295,300 L310,300 L310,340 L325,340 L325,380 L345,380 L345,420
              L380,420 L380,370 L400,370 L400,330 L418,330 L418,285 L432,285 L432,250 L444,250 L444,222 L452,222 L452,200 L458,200 L458,182 L462,182 L462,172 L466,172 L466,165 L470,165 L470,172 L474,172 L474,182 L478,182 L478,200 L484,200 L484,222 L492,222 L492,250 L504,250 L504,285 L518,285 L518,330 L536,330 L536,370 L556,370 L556,420
              L600,420 L600,380 L618,380 L618,340 L632,340 L632,295 L648,295 L648,255 L660,255 L660,225 L668,225 L668,205 L674,205 L674,190 L678,190 L678,180 L682,180 L682,172 L686,172 L686,180 L690,180 L690,190 L694,190 L694,205 L700,205 L700,225 L708,225 L708,255 L720,255 L720,295 L736,295 L736,340 L750,340 L750,380 L768,380 L768,420
              L810,420 L810,375 L828,375 L828,335 L844,335 L844,290 L858,290 L858,252 L870,252 L870,222 L878,222 L878,202 L884,202 L884,186 L888,186 L888,175 L892,175 L892,167 L896,167 L896,175 L900,175 L900,186 L904,186 L904,202 L910,202 L910,222 L918,222 L918,252 L930,252 L930,290 L944,290 L944,335 L960,335 L960,375 L978,375 L978,420
              L1020,420 L1020,380 L1038,380 L1038,340 L1054,340 L1054,300 L1068,300 L1068,262 L1080,262 L1080,232 L1090,232 L1090,210 L1096,210 L1096,194 L1100,194 L1100,182 L1104,182 L1104,174 L1108,174 L1108,182 L1112,182 L1112,194 L1116,194 L1116,210 L1122,210 L1122,232 L1132,232 L1132,262 L1144,262 L1144,300 L1158,300 L1158,340 L1174,340 L1174,380 L1192,380 L1192,420
              L1240,420 L1240,390 L1255,390 L1255,370 L1265,370 L1265,355 L1270,355 L1270,340 L1280,340 L1280,355 L1285,355 L1285,370 L1295,370 L1295,390 L1310,390 L1310,420
              L1360,420 L1360,400 L1375,400 L1375,380 L1385,380 L1385,365 L1395,365 L1395,355 L1400,355 L1400,345 L1405,345 L1405,355 L1410,355 L1410,365 L1420,365 L1420,380 L1430,380 L1430,400 L1440,400
              L1440,560 Z
            " fill="url(#skyBack)" />
            {/* Distant windows - amber glow */}
            <g fill="#f5a020" opacity="0.35">
              {[95,260,466,682,896,1104,1400].map((x, i) => (
                <g key={i}>
                  <rect x={x-12} y={210+(i%2)*8} width="4" height="5" rx="0.5"/>
                  <rect x={x+8}  y={220+(i%3)*6} width="4" height="5" rx="0.5"/>
                  <rect x={x-6}  y={230+(i%2)*10} width="4" height="5" rx="0.5"/>
                </g>
              ))}
            </g>
          </svg>
        </div>

        {/* MID layer — main Miami Art Deco skyline */}
        <div className="absolute bottom-0 left-0 right-0" style={{ transform: 'translateY(var(--sky-mid, 0px))', willChange: 'transform' }}>
          <svg viewBox="0 0 1440 480" preserveAspectRatio="xMidYMax slice" className="w-full"
            style={{ height: '72vh', maxHeight: '560px' }}>
            <defs>
              <linearGradient id="skyMid" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#200c38" stopOpacity="0.92" />
                <stop offset="50%" stopColor="#180828" stopOpacity="0.96" />
                <stop offset="100%" stopColor="#0c0616" stopOpacity="1" />
              </linearGradient>
              <filter id="neonGlow">
                <feGaussianBlur stdDeviation="2" result="b"/>
                <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
              </filter>
            </defs>
            <path d="
              M0,480 L0,360
              L15,360 L15,320 L28,320 L28,285 L38,285 L38,255 L45,255 L45,230 L50,230 L50,210 L54,210 L54,195 L58,195 L58,182 L62,182 L62,172 L65,172 L65,162 L68,162 L68,155 L71,155 L71,148 L74,148 L74,155 L77,155 L77,162 L80,162 L80,172 L83,172 L83,182 L87,182 L87,195 L91,195 L91,210 L95,210 L95,230 L100,230 L100,255 L108,255 L108,285 L118,285 L118,320 L131,320 L131,360
              L155,360 L155,318 L172,318 L172,280 L185,280 L185,248 L196,248 L196,220 L205,220 L205,198 L212,198 L212,180 L218,180 L218,167 L223,167 L223,157 L227,157 L227,148 L231,148 L231,140 L234,140 L234,134 L237,134 L237,140 L240,140 L240,148 L244,148 L244,157 L248,157 L248,167 L253,167 L253,180 L259,180 L259,198 L266,198 L266,220 L275,220 L275,248 L286,248 L286,280 L299,280 L299,318 L316,318 L316,360
              L342,360 L342,315 L360,315 L360,272 L375,272 L375,236 L388,236 L388,205 L399,205 L399,180 L408,180 L408,160 L415,160 L415,144 L421,144 L421,132 L426,132 L426,122 L430,122 L430,114 L434,114 L434,108 L437,108 L437,114 L440,114 L440,122 L444,122 L444,132 L449,132 L449,144 L455,144 L455,160 L462,160 L462,180 L471,180 L471,205 L482,205 L482,236 L495,236 L495,272 L510,272 L510,315 L528,315 L528,360
              L558,360 L558,315 L576,315 L576,274 L590,274 L590,240 L602,240 L602,210 L613,210 L613,185 L622,185 L622,165 L629,165 L629,150 L634,150 L634,138 L638,138 L638,128 L642,128 L642,120 L646,120 L646,114 L649,114 L649,120 L652,120 L652,128 L656,128 L656,138 L660,138 L660,150 L665,150 L665,165 L672,165 L672,185 L681,185 L681,210 L692,210 L692,240 L704,240 L704,274 L718,274 L718,315 L736,315 L736,360
              L762,360 L762,318 L779,318 L779,280 L793,280 L793,246 L806,246 L806,218 L817,218 L817,195 L826,195 L826,177 L833,177 L833,164 L838,164 L838,154 L842,154 L842,146 L846,146 L846,140 L850,140 L850,135 L853,135 L853,140 L856,140 L856,146 L860,146 L860,154 L864,154 L864,164 L869,164 L869,177 L876,177 L876,195 L885,195 L885,218 L896,218 L896,246 L909,246 L909,280 L923,280 L923,318 L940,318 L940,360
              L966,360 L966,315 L983,315 L983,276 L997,276 L997,242 L1009,242 L1009,213 L1020,213 L1020,188 L1029,188 L1029,168 L1036,168 L1036,153 L1041,153 L1041,141 L1045,141 L1045,132 L1049,132 L1049,124 L1053,124 L1053,118 L1056,118 L1056,124 L1059,124 L1059,132 L1063,132 L1063,141 L1067,141 L1067,153 L1072,153 L1072,168 L1079,168 L1079,188 L1088,188 L1088,213 L1099,213 L1099,242 L1111,242 L1111,276 L1125,276 L1125,315 L1142,315 L1142,360
              L1168,360 L1168,325 L1184,325 L1184,292 L1198,292 L1198,264 L1210,264 L1210,240 L1220,240 L1220,220 L1228,220 L1228,204 L1234,204 L1234,192 L1238,192 L1238,184 L1242,184 L1242,192 L1246,192 L1246,204 L1252,204 L1252,220 L1260,220 L1260,240 L1270,240 L1270,264 L1282,264 L1282,292 L1296,292 L1296,325 L1312,325 L1312,360
              L1340,360 L1340,338 L1355,338 L1355,320 L1365,320 L1365,310 L1372,310 L1372,338 L1380,338 L1380,360
              L1400,360 L1400,345 L1412,345 L1412,335 L1420,335 L1420,328 L1427,328 L1427,345 L1440,345 L1440,480 Z
            " fill="url(#skyMid)" />
            {/* Neon spires */}
            <g filter="url(#neonGlow)">
              <polygon points="71,144 74,130 77,144" fill="#ff2d78" opacity="0.9"/>
              <polygon points="234,130 237,115 240,130" fill="#5df2ff" opacity="0.9"/>
              <polygon points="430,110 434,94 437,110" fill="#ff2d78" opacity="0.9"/>
              <polygon points="646,110 649,94 652,110" fill="#ffd37a" opacity="0.9"/>
              <polygon points="850,131 853,115 856,131" fill="#5df2ff" opacity="0.9"/>
              <polygon points="1049,118 1053,102 1056,118" fill="#ff2d78" opacity="0.9"/>
              <polygon points="1242,180 1246,164 1250,180" fill="#ffd37a" opacity="0.9"/>
            </g>
            {/* Windows — warm amber + cyan */}
            <g opacity="0.65">
              {[65,237,430,649,853,1056,1242].map((cx, i) => (
                <g key={i}>
                  {[-28,-18,-8,8,18,28].map((dx, j) => (
                    <rect key={j} x={cx+dx} y={155+(j%3)*18} width="5" height="7" rx="0.8"
                      fill={j%2===0 ? '#f5a020' : '#5df2ff'} opacity={0.5+j*0.08}/>
                  ))}
                </g>
              ))}
            </g>
          </svg>
        </div>

        {/* FRONT layer — close silhouette + palm trees + water */}
        <div className="absolute bottom-0 left-0 right-0" style={{ transform: 'translateY(var(--sky-front, 0px))', willChange: 'transform' }}>
          <svg viewBox="0 0 1440 320" preserveAspectRatio="xMidYMax slice" className="w-full"
            style={{ height: '58vh', maxHeight: '440px' }}>
            <defs>
              <linearGradient id="skyFront" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0e0520" stopOpacity="1"/>
                <stop offset="100%" stopColor="#050210" stopOpacity="1"/>
              </linearGradient>
              <linearGradient id="waterGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#1a0835" stopOpacity="0.9"/>
                <stop offset="50%" stopColor="#0d0420" stopOpacity="0.95"/>
                <stop offset="100%" stopColor="#030210" stopOpacity="1"/>
              </linearGradient>
              <filter id="glow2">
                <feGaussianBlur stdDeviation="1.5" result="b"/>
                <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
              </filter>
            </defs>

            {/* Front buildings */}
            <path d="
              M0,320 L0,240
              L18,240 L18,218 L28,218 L28,200 L36,200 L36,186 L42,186 L42,174 L48,174 L48,166 L53,166 L53,158 L57,158 L57,166 L61,166 L61,174 L67,174 L67,186 L73,186 L73,200 L81,200 L81,218 L91,218 L91,240
              L110,240 L110,218 L124,218 L124,200 L134,200 L134,185 L142,185 L142,172 L149,172 L149,162 L155,162 L155,155 L160,155 L160,162 L165,162 L165,172 L172,172 L172,185 L180,185 L180,200 L190,200 L190,218 L204,218 L204,240
              L228,240 L228,215 L244,215 L244,196 L256,196 L256,180 L266,180 L266,166 L275,166 L275,156 L282,156 L282,148 L288,148 L288,142 L293,142 L293,148 L298,148 L298,156 L305,156 L305,166 L314,166 L314,180 L324,180 L324,196 L336,196 L336,215 L352,215 L352,240
              L378,240 L378,214 L395,214 L395,194 L408,194 L408,178 L419,178 L419,164 L428,164 L428,154 L435,154 L435,146 L441,146 L441,140 L447,140 L447,135 L452,135 L452,140 L457,140 L457,146 L463,146 L463,154 L470,154 L470,164 L479,164 L479,178 L490,178 L490,194 L503,194 L503,214 L520,214 L520,240
              L546,240 L546,216 L562,216 L562,196 L575,196 L575,180 L586,180 L586,167 L595,167 L595,157 L602,157 L602,149 L608,149 L608,143 L613,143 L613,149 L618,149 L618,157 L625,157 L625,167 L634,167 L634,180 L645,180 L645,196 L658,196 L658,216 L674,216 L674,240
              L700,240 L700,216 L717,216 L717,196 L730,196 L730,180 L741,180 L741,167 L750,167 L750,157 L757,157 L757,149 L763,149 L763,143 L768,143 L768,149 L773,149 L773,157 L780,157 L780,167 L789,167 L789,180 L800,180 L800,196 L813,196 L813,216 L829,216 L829,240
              L855,240 L855,215 L871,215 L871,196 L884,196 L884,180 L895,180 L895,167 L904,167 L904,157 L911,157 L911,149 L917,149 L917,143 L922,143 L922,149 L927,149 L927,157 L934,157 L934,167 L943,167 L943,180 L954,180 L954,196 L967,196 L967,215 L983,215 L983,240
              L1010,240 L1010,218 L1026,218 L1026,200 L1039,200 L1039,186 L1049,186 L1049,174 L1058,174 L1058,164 L1065,164 L1065,156 L1071,156 L1071,164 L1077,164 L1077,174 L1086,174 L1086,186 L1096,186 L1096,200 L1109,200 L1109,218 L1125,218 L1125,240
              L1150,240 L1150,220 L1164,220 L1164,206 L1175,206 L1175,195 L1183,195 L1183,186 L1189,186 L1189,196 L1196,196 L1196,210 L1206,210 L1206,224 L1218,224 L1218,240
              L1240,240 L1240,225 L1253,225 L1253,216 L1262,216 L1262,225 L1275,225 L1275,240
              L1298,240 L1298,228 L1310,228 L1310,220 L1320,220 L1320,214 L1328,214 L1328,228 L1340,228 L1340,240
              L1365,240 L1365,252 L1380,252 L1380,244 L1395,244 L1395,252 L1410,252 L1410,244 L1425,244 L1425,252 L1440,252 L1440,320 Z
            " fill="url(#skyFront)" />

            {/* Building signs — neon */}
            <g filter="url(#glow2)" fontSize="5" fontFamily="monospace" fontWeight="bold">
              <text x="42"   y="153" fill="#ff2d78" opacity="0.85">VICE</text>
              <text x="152"  y="150" fill="#5df2ff" opacity="0.85">OCEAN</text>
              <text x="282"  y="138" fill="#ffd37a" opacity="0.85">PALACE</text>
              <text x="441"  y="131" fill="#ff2d78" opacity="0.9">CASINO</text>
              <text x="608"  y="139" fill="#5df2ff" opacity="0.85">PLAZA</text>
              <text x="763"  y="139" fill="#ffd37a" opacity="0.9">GRAND</text>
              <text x="917"  y="139" fill="#ff2d78" opacity="0.85">MARINA</text>
              <text x="1065" y="151" fill="#5df2ff" opacity="0.85">HOTEL</text>
            </g>

            {/* VICE CITY neon billboard — atop center tower */}
            <g filter="url(#gf2)" transform="translate(640,148)">
              <rect x="-48" y="-13" width="96" height="22" rx="2" fill="#08021a" stroke="#ff2d78" strokeWidth="0.7" opacity="0.95"/>
              <rect x="-46" y="-11" width="92" height="18" rx="1.5" fill="#0d0228" opacity="0.98"/>
              <text x="0" y="1" textAnchor="middle" fontSize="9" fontFamily="monospace" fontWeight="bold" fill="#ff2d78" opacity="0.95" letterSpacing="3">VICE CITY</text>
              <text x="0" y="1" textAnchor="middle" fontSize="9" fontFamily="monospace" fontWeight="bold" fill="#ff2d78" opacity="0.35" letterSpacing="3" filter="url(#gf2)">VICE CITY</text>
            </g>

            {/* Speedboat on water */}
            <g transform="translate(1250,258)" filter="url(#gf2)" opacity="0.75">
              <path d="M-30,0 Q-15,-8 0,-10 Q15,-10 30,-6 L25,0 Z" fill="#0a0520"/>
              <path d="M-25,0 L25,0 Q22,4 0,5 Q-20,5 -25,0Z" fill="#120830"/>
              <line x1="-2" y1="-10" x2="-2" y2="-26" stroke="#ff2d78" strokeWidth="1" opacity="0.8"/>
              <path d="M-2,-26 L-2,-18 L10,-22 Z" fill="#ff2d78" opacity="0.7"/>
              <path d="M-30,2 Q-40,1 -55,3" stroke="#5df2ff" strokeWidth="0.8" fill="none" opacity="0.5"/>
            </g>
            {/* Neon window lights (front) */}
            <g opacity="0.8">
              {[57,160,293,452,613,768,922,1071].map((cx, i) => (
                <g key={i}>
                  {[-22,-10,4,14,24].map((dx, j) => (
                    <rect key={j} x={cx+dx} y={170+(j%3)*14} width="6" height="8" rx="1"
                      fill={['#f5a020','#5df2ff','#ff2d78','#ffd37a','#ff9060'][j%5]}
                      opacity={0.4+j*0.1}/>
                  ))}
                </g>
              ))}
            </g>

            {/* Palm trees */}
            {([
              {x:95, h:90, s:1},
              {x:220, h:78, s:0.85},
              {x:555, h:95, s:1.05},
              {x:710, h:82, s:0.9},
              {x:870, h:92, s:1},
              {x:1040, h:80, s:0.88},
              {x:1200, h:88, s:0.95},
              {x:1355, h:76, s:0.85},
            ] as {x:number;h:number;s:number}[]).map(({x, h, s}, i) => (
              <g key={i} transform={`translate(${x},250) scale(${s})`} opacity="0.92">
                {/* Trunk */}
                <path d={`M0,0 Q${(i%2===0?-3:3)},${-h*0.4} 2,${-h}`}
                  stroke="#1a0828" strokeWidth="4" fill="none" strokeLinecap="round"/>
                {/* Fronds */}
                {[0,45,90,135,180,225,270,315].map((angle, fi) => (
                  <path
                    key={fi}
                    d={`M2,${-h} Q${2+Math.cos((angle*Math.PI/180))*22},${-h+Math.sin((angle*Math.PI/180))*14-8} ${2+Math.cos((angle*Math.PI/180))*36},${-h+Math.sin((angle*Math.PI/180))*22-4}`}
                    stroke="#0d1f10" strokeWidth="2.5" fill="none" strokeLinecap="round"
                    opacity={0.7 + (fi%3)*0.1}
                  />
                ))}
              </g>
            ))}

            {/* Water / ocean line */}
            <rect x="0" y="252" width="1440" height="68" fill="url(#waterGrad)" />
            {/* Water shimmer lines */}
            <g opacity="0.18" stroke="#ff2d78" strokeWidth="0.5">
              {[260,268,276,284,292].map((y, i) => (
                <line key={i} x1="0" y1={y} x2="1440" y2={y}/>
              ))}
            </g>
            <g opacity="0.12" stroke="#5df2ff" strokeWidth="0.5">
              {[264,272,280,288].map((y, i) => (
                <line key={i} x1="100" y1={y} x2="1340" y2={y}/>
              ))}
            </g>
            {/* Neon reflections in water */}
            <g opacity="0.15" filter="url(#glow2)">
              {[57,160,293,452,613,768,922,1071].map((cx, i) => (
                <rect key={i} x={cx-2} y="255" width="4" height="30" rx="2"
                  fill={['#ff2d78','#5df2ff','#ffd37a'][i%3]} opacity="0.6"/>
              ))}
            </g>
          </svg>
        </div>

        {/* Fade to page bg at very bottom */}
        <div className="absolute bottom-0 left-0 right-0 h-24 pointer-events-none"
          style={{ background: 'linear-gradient(to bottom, transparent 0%, #08131a 100%)' }} />
      </div>

      {/* Overlays */}
      <div className="absolute inset-0 grid-bg opacity-10 pointer-events-none" aria-hidden />
      <div className="absolute inset-0 scanlines pointer-events-none" aria-hidden />
      <NeonParticles />

      {/* Content */}
      <div className="relative z-10 w-full max-w-5xl mx-auto px-4 sm:px-6 text-center" style={{ paddingBottom: '18vh' }}>
        <div className="mb-5 flex items-center justify-center gap-3">
          <span className="live-dot" aria-hidden />
          <span className="font-mono text-[0.6rem] sm:text-[0.65rem] tracking-[0.35em] uppercase text-neon-pink">
            {t('hero.eyebrow')}
          </span>
        </div>

        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-neon-pink/30 bg-neon-pink/8 px-4 py-1.5">
          <span className="font-mono text-[0.58rem] tracking-[0.3em] uppercase text-neon-pink">
            {t('hero.breakingTag')}
          </span>
        </div>

        <h1
          id="hero-title"
          className="font-display text-6xl sm:text-8xl md:text-9xl lg:text-[10rem] xl:text-[11rem] leading-none tracking-[0.04em] mb-3"
          aria-label="GTA VI"
        >
          {'GTA VI'.split('').map((char, i) => (
            <span key={i} className="stagger-letter neon-text-yellow" aria-hidden
              style={{ opacity: 0, transform: 'translateY(24px) skewX(-4deg)' }}>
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

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mb-10">
          <a href={`/${locale}/${forumPath(locale)}`} className="btn-neon w-full sm:w-auto">
            💬 {t('nav.forum')}
          </a>
          {/* Only show register CTA to guests; logged-in users see Theories link */}
          {authed === false && (
            <a href={`/${locale}/auth/register`} className="btn-ghost w-full sm:w-auto border-neon-yellow/40 hover:bg-neon-yellow/10 hover:text-neon-yellow">
              ⚡ {t('nav.signUp')}
            </a>
          )}
          {authed === true && (
            <a href={`/${locale}/${theoriesPath(locale)}`} className="btn-ghost w-full sm:w-auto border-neon-yellow/40 hover:bg-neon-yellow/10 hover:text-neon-yellow">
              🔍 {t('nav.theories')}
            </a>
          )}
        </div>

        <Countdown />
      </div>

      <div className="absolute bottom-0 left-0 right-0 h-32 pointer-events-none"
        style={{ background: 'linear-gradient(to bottom, transparent, #08131a)' }} aria-hidden />
    </section>
  );
}
