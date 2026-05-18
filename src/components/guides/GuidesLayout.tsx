'use client';

import ArticleGrid from '@/components/article/ArticleGrid';
import type { Article, Locale } from '@/types';
import { cn } from '@/lib/utils';

// All GTA games in release order
export const GTA_GAMES = [
  {
    tag: 'all',
    title: 'Tüm Rehberler',
    year: null,
    subtitle: null,
    color: 'cyan',
    accent: '#5df2ff',
    logo: '◈',
  },
  {
    tag: 'gta_iii',
    title: 'Grand Theft Auto III',
    year: 2001,
    subtitle: 'Liberty City',
    color: 'orange',
    accent: '#ff8c42',
    logo: 'III',
  },
  {
    tag: 'vice_city',
    title: 'GTA Vice City',
    year: 2002,
    subtitle: 'Vice City',
    color: 'pink',
    accent: '#ff6eb4',
    logo: 'VC',
  },
  {
    tag: 'san_andreas',
    title: 'GTA San Andreas',
    year: 2004,
    subtitle: 'San Andreas',
    color: 'green',
    accent: '#7bc67e',
    logo: 'SA',
  },
  {
    tag: 'liberty_city',
    title: 'GTA Liberty City Stories',
    year: 2005,
    subtitle: 'Liberty City',
    color: 'slate',
    accent: '#94a3b8',
    logo: 'LCS',
  },
  {
    tag: 'gta_iv',
    title: 'Grand Theft Auto IV',
    year: 2008,
    subtitle: 'Liberty City',
    color: 'blue',
    accent: '#60a5fa',
    logo: 'IV',
  },
  {
    tag: 'gta_v',
    title: 'Grand Theft Auto V',
    year: 2013,
    subtitle: 'Los Santos',
    color: 'yellow',
    accent: '#ffd37a',
    logo: 'V',
  },
  {
    tag: 'gta_vi',
    title: 'Grand Theft Auto VI',
    year: 2026,
    subtitle: 'Vice City · Leonida',
    color: 'neon',
    accent: '#ff7d66',
    logo: 'VI',
  },
] as const;

type GameTag = typeof GTA_GAMES[number]['tag'];

interface GuidesLayoutProps {
  locale: Locale;
  guides: Article[];
  allGuides: Article[];
  activeGame: string | null;
  guidesPath: string;
  t: (key: string) => string;
}

const COLOR_MAP: Record<string, { border: string; text: string; bg: string; activeBg: string; activeBorder: string }> = {
  cyan:    { border: 'border-neon-cyan/20',  text: 'text-neon-cyan',   bg: 'bg-neon-cyan/5',   activeBg: 'bg-neon-cyan/12',   activeBorder: 'border-neon-cyan/60' },
  orange:  { border: 'border-orange-500/20', text: 'text-orange-400',  bg: 'bg-orange-500/5',  activeBg: 'bg-orange-500/12',  activeBorder: 'border-orange-500/60' },
  pink:    { border: 'border-pink-400/20',   text: 'text-pink-400',    bg: 'bg-pink-500/5',    activeBg: 'bg-pink-500/12',    activeBorder: 'border-pink-400/60' },
  green:   { border: 'border-green-500/20',  text: 'text-green-400',   bg: 'bg-green-500/5',   activeBg: 'bg-green-500/12',   activeBorder: 'border-green-500/60' },
  slate:   { border: 'border-slate-400/20',  text: 'text-slate-400',   bg: 'bg-slate-500/5',   activeBg: 'bg-slate-500/12',   activeBorder: 'border-slate-400/60' },
  blue:    { border: 'border-blue-400/20',   text: 'text-blue-400',    bg: 'bg-blue-500/5',    activeBg: 'bg-blue-500/12',    activeBorder: 'border-blue-400/60' },
  yellow:  { border: 'border-neon-yellow/20', text: 'text-neon-yellow', bg: 'bg-neon-yellow/5', activeBg: 'bg-neon-yellow/12', activeBorder: 'border-neon-yellow/60' },
  neon:    { border: 'border-neon-pink/20',  text: 'text-neon-pink',   bg: 'bg-neon-pink/5',   activeBg: 'bg-neon-pink/12',   activeBorder: 'border-neon-pink/60' },
};

function countByGame(guides: Article[], tag: string) {
  if (tag === 'all') return guides.length;
  return guides.filter(g => g.frontmatter.game_tag === tag).length;
}

export default function GuidesLayout({ locale, guides, allGuides, activeGame, guidesPath }: GuidesLayoutProps) {
  const currentGame = activeGame ?? 'all';

  const activeInfo = GTA_GAMES.find(g => g.tag === currentGame) ?? GTA_GAMES[0];
  const colors = COLOR_MAP[activeInfo.color];

  return (
    <div className="pt-24 pb-20">
      {/* Page header */}
      <div className="relative overflow-hidden mb-10">
        <div
          className="absolute inset-0 opacity-20"
          style={{ background: `radial-gradient(ellipse at 50% 0%, ${activeInfo.accent}44 0%, transparent 70%)` }}
          aria-hidden
        />
        <div className="absolute inset-0 grid-bg opacity-15 pointer-events-none" aria-hidden />
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 py-14 text-center">
          <p className="font-mono text-xs tracking-[0.35em] uppercase mb-3" style={{ color: activeInfo.accent }}>
            GTAViceNews Rehberleri
          </p>
          <h1 className="font-display text-4xl sm:text-5xl md:text-6xl tracking-wide neon-text-yellow mb-3">
            {currentGame === 'all' ? 'GTA Rehberleri' : activeInfo.title}
          </h1>
          {activeInfo.subtitle && (
            <p className="font-mono text-sm text-ink-muted tracking-widest mb-1">{activeInfo.subtitle}</p>
          )}
          {activeInfo.year && (
            <p className="font-mono text-xs text-ink-dim tracking-widest">
              {activeInfo.year === 2026 ? '2026 — Yakında' : `${activeInfo.year} yılında çıktı`}
            </p>
          )}
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-col lg:flex-row gap-8">

          {/* ─── Main content ─────────────────────────────── */}
          <main className="flex-1 min-w-0">
            {guides.length === 0 ? (
              <div className="glass rounded-2xl border border-white/8 p-16 text-center">
                <p className="text-5xl mb-4">🎮</p>
                <p className="font-display text-xl tracking-widest text-ink-muted mb-2">Henüz rehber yok</p>
                <p className="font-mono text-xs text-ink-dim">
                  {activeInfo.title} için rehberler yakında eklenecek.
                </p>
                <a
                  href={guidesPath}
                  className="inline-block mt-6 font-mono text-xs text-neon-cyan hover:text-neon-yellow transition-colors"
                >
                  ← Tüm rehberleri gör
                </a>
              </div>
            ) : (
              <ArticleGrid articles={guides} locale={locale} />
            )}
          </main>

          {/* ─── Game sidebar ─────────────────────────────── */}
          <aside className="lg:w-72 xl:w-80 shrink-0">
            <div className="sticky top-24">
              <p className="font-mono text-[0.65rem] tracking-[0.35em] uppercase text-ink-dim mb-4 px-1">
                Oyuna Göre Filtrele
              </p>

              <nav className="space-y-2" aria-label="GTA Games filter">
                {GTA_GAMES.map(game => {
                  const count = countByGame(allGuides, game.tag);
                  const isActive = currentGame === game.tag;
                  const c = COLOR_MAP[game.color];
                  const href = game.tag === 'all' ? guidesPath : `${guidesPath}?game=${game.tag}`;
                  const isUpcoming = game.year === 2026;

                  return (
                    <a
                      key={game.tag}
                      href={href}
                      aria-current={isActive ? 'page' : undefined}
                      className={cn(
                        'group flex items-center gap-3 px-4 py-3.5 rounded-xl border transition-all duration-200',
                        isActive
                          ? `${c.activeBg} ${c.activeBorder}`
                          : `${c.bg} ${c.border} hover:${c.activeBg} hover:${c.activeBorder}`,
                      )}
                    >
                      {/* Logo badge */}
                      <span
                        className={cn(
                          'flex-shrink-0 w-10 h-10 rounded-lg flex items-center justify-center font-display text-xs font-bold border transition-all',
                          isActive ? `${c.activeBg} ${c.activeBorder}` : 'bg-white/5 border-white/10',
                        )}
                        style={isActive ? { color: game.accent } : {}}
                      >
                        {game.tag === 'all' ? (
                          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                            <path d="M1 7h12M7 1v12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                          </svg>
                        ) : (
                          <span className={isActive ? '' : 'text-ink-dim'}>{game.logo}</span>
                        )}
                      </span>

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <p className={cn(
                          'font-display text-sm tracking-wide leading-tight truncate transition-colors',
                          isActive ? c.text : 'text-ink-muted group-hover:text-ink',
                        )}>
                          {game.tag === 'all' ? 'Tüm Rehberler' : game.title.replace('Grand Theft Auto ', 'GTA ')}
                        </p>
                        {game.year && (
                          <p className="font-mono text-[0.58rem] text-ink-dim mt-0.5 tracking-widest">
                            {isUpcoming ? `${game.year} · Upcoming` : `${game.year} · ${game.subtitle}`}
                          </p>
                        )}
                      </div>

                      {/* Count badge */}
                      {count > 0 && (
                        <span className={cn(
                          'flex-shrink-0 font-mono text-[0.6rem] px-2 py-0.5 rounded-full border',
                          isActive
                            ? `${c.activeBg} ${c.activeBorder} ${c.text}`
                            : 'bg-white/5 border-white/10 text-ink-dim',
                        )}>
                          {count}
                        </span>
                      )}

                      {/* Upcoming badge */}
                      {isUpcoming && count === 0 && (
                        <span className="flex-shrink-0 font-mono text-[0.55rem] px-1.5 py-0.5 rounded border border-neon-pink/30 text-neon-pink bg-neon-pink/5">
                          Yakında
                        </span>
                      )}
                    </a>
                  );
                })}
              </nav>

              {/* Info box */}
              <div className="mt-6 p-4 rounded-xl bg-bg-card border border-white/8">
                <p className="font-mono text-[0.6rem] text-ink-dim leading-relaxed tracking-wider">
                  Rehberler gerçek oyun bilgileri içerir. GTA VI rehberleri oyun çıkışından sonra güncellenecektir.
                </p>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
