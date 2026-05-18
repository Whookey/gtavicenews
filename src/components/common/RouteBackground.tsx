'use client';

import { usePathname } from 'next/navigation';
import { useMemo } from 'react';

// Pure CSS gradient backgrounds — zero paint cost, GPU composited
// Each variant is just radial/linear gradients + a pattern overlay

const VARIANTS = {
  forum: {
    base: 'linear-gradient(180deg, #020d14 0%, #061520 40%, #08131a 100%)',
    accent: 'radial-gradient(ellipse 900px 300px at 50% 25%, rgba(93,242,255,0.07) 0%, transparent 70%)',
    grid: 'rgba(93,242,255,0.04)',
  },
  conspiracy: {
    base: 'linear-gradient(180deg, #050308 0%, #0a0510 45%, #04090e 100%)',
    accent: 'radial-gradient(ellipse 700px 400px at 50% 35%, rgba(255,68,68,0.06) 0%, transparent 70%)',
    grid: 'rgba(255,211,122,0.025)',
  },
  championship: {
    base: 'linear-gradient(180deg, #060400 0%, #0d0900 35%, #08131a 100%)',
    accent: 'radial-gradient(ellipse 1000px 400px at 50% 0%, rgba(255,211,122,0.10) 0%, rgba(255,125,50,0.04) 50%, transparent 80%)',
    grid: 'rgba(255,211,122,0.03)',
  },
  profile: {
    base: 'linear-gradient(180deg, #04080f 0%, #08101a 35%, #08131a 100%)',
    accent: 'radial-gradient(ellipse 800px 250px at 50% 60%, rgba(255,125,102,0.10) 0%, transparent 70%)',
    grid: 'rgba(255,125,102,0.025)',
  },
  nightclub: {
    base: 'linear-gradient(180deg, #020006 0%, #080010 40%, #04090e 100%)',
    accent: 'radial-gradient(ellipse 600px 500px at 35% 30%, rgba(168,85,247,0.08) 0%, transparent 65%), radial-gradient(ellipse 500px 400px at 65% 30%, rgba(255,125,102,0.07) 0%, transparent 65%)',
    grid: 'rgba(168,85,247,0.03)',
  },
  cinematic: {
    base: 'linear-gradient(180deg, #000000 0%, #050505 25%, #04090e 100%)',
    accent: 'radial-gradient(ellipse 700px 500px at 50% 15%, rgba(255,255,255,0.05) 0%, transparent 65%)',
    grid: 'rgba(255,255,255,0.015)',
  },
  newsroom: {
    base: 'linear-gradient(180deg, #0d0004 0%, #120008 35%, #04090e 100%)',
    accent: 'radial-gradient(ellipse 900px 350px at 50% 0%, rgba(255,30,60,0.09) 0%, transparent 70%)',
    grid: 'rgba(255,30,60,0.03)',
  },
  mapgrid: {
    base: 'linear-gradient(180deg, #030a05 0%, #040e08 35%, #04090e 100%)',
    accent: 'radial-gradient(ellipse 600px 200px at 50% 45%, rgba(34,197,94,0.06) 0%, transparent 70%)',
    grid: 'rgba(34,197,94,0.04)',
  },
  default: {
    base: 'linear-gradient(180deg, #030810 0%, #08131a 100%)',
    accent: 'radial-gradient(ellipse 800px 300px at 50% 20%, rgba(93,242,255,0.04) 0%, transparent 70%)',
    grid: 'rgba(93,242,255,0.025)',
  },
} as const;

type Variant = keyof typeof VARIANTS;

function detectVariant(pathname: string): Variant {
  const p = pathname;
  if (/\/(forum|foro)(\/|$)/.test(p)) return 'forum';
  if (/\/(theories|teoriler|teorias|theorien)(\/|$)/.test(p)) return 'conspiracy';
  if (/\/(leaderboard|liderlik|clasificacion|bestenliste)(\/|$)/.test(p)) return 'championship';
  if (/\/(profile|profil|perfil)(\/|$)/.test(p)) return 'profile';
  if (/\/auth\//.test(p)) return 'nightclub';
  if (/\/trailer(\/|$)/.test(p)) return 'cinematic';
  if (/\/(news|haberler|noticias|nachrichten)(\/|$)/.test(p)) return 'newsroom';
  if (/\/(guides|rehber|guia|leitfaden)(\/|$)/.test(p)) return 'mapgrid';
  return 'default';
}

export default function RouteBackground() {
  const pathname = usePathname();
  const variant = useMemo(() => detectVariant(pathname), [pathname]);
  const v = VARIANTS[variant];

  return (
    <div
      className="fixed inset-0 pointer-events-none overflow-hidden"
      style={{ zIndex: -3, willChange: 'background' }}
      aria-hidden
    >
      {/* Base gradient */}
      <div style={{ position: 'absolute', inset: 0, background: v.base }} />

      {/* Accent glow */}
      <div style={{
        position: 'absolute', inset: 0,
        background: v.accent,
        filter: 'blur(1px)',
      }} />

      {/* Subtle grid overlay */}
      <div style={{
        position: 'absolute', inset: 0,
        backgroundImage: `linear-gradient(${v.grid} 1px, transparent 1px), linear-gradient(90deg, ${v.grid} 1px, transparent 1px)`,
        backgroundSize: '64px 64px',
        maskImage: 'radial-gradient(ellipse at center, black 20%, transparent 80%)',
        WebkitMaskImage: 'radial-gradient(ellipse at center, black 20%, transparent 80%)',
        opacity: 0.7,
      }} />
    </div>
  );
}
