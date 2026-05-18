'use client';

import { useTranslations } from 'next-intl';
import ArticleGrid from '@/components/article/ArticleGrid';
import type { Article, Locale } from '@/types';
import { cn } from '@/lib/utils';
import { guidesPath } from '@/lib/paths';

export const GTA_GAMES = [
  { tag: 'all',          title: 'All Guides',              year: null, subtitle: null,                color: 'cyan',   accent: '#5df2ff', logo: '◈'   },
  { tag: 'gta_iii',      title: 'Grand Theft Auto III',    year: 2001, subtitle: 'Liberty City',     color: 'orange', accent: '#ff8c42', logo: 'III'  },
  { tag: 'vice_city',    title: 'GTA Vice City',           year: 2002, subtitle: 'Vice City',        color: 'pink',   accent: '#ff6eb4', logo: 'VC'   },
  { tag: 'san_andreas',  title: 'GTA San Andreas',         year: 2004, subtitle: 'San Andreas',      color: 'green',  accent: '#7bc67e', logo: 'SA'   },
  { tag: 'liberty_city', title: 'GTA Liberty City Stories',year: 2005, subtitle: 'Liberty City',     color: 'slate',  accent: '#94a3b8', logo: 'LCS'  },
  { tag: 'gta_iv',       title: 'Grand Theft Auto IV',     year: 2008, subtitle: 'Liberty City',     color: 'blue',   accent: '#60a5fa', logo: 'IV'   },
  { tag: 'gta_v',        title: 'Grand Theft Auto V',      year: 2013, subtitle: 'Los Santos',       color: 'yellow', accent: '#ffd37a', logo: 'V'    },
  { tag: 'gta_vi',       title: 'Grand Theft Auto VI',     year: 2026, subtitle: 'Vice City · Leonida', color: 'neon', accent: '#ff7d66', logo: 'VI'  },
] as const;

type GameTag = typeof GTA_GAMES[number]['tag'];

interface GuidesLayoutProps {
  locale: Locale;
  guides: Article[];
  allGuides: Article[];
  activeGame: string | null;
}

const COLOR_MAP: Record<string, { border: string; text: string; bg: string; activeBg: string; activeBorder: string }> = {
  cyan:    { border: 'border-neon-cyan/20',   text: 'text-neon-cyan',   bg: 'bg-neon-cyan/5',   activeBg: 'bg-neon-cyan/12',   activeBorder: 'border-neon-cyan/60'   },
  orange:  { border: 'border-orange-500/20',  text: 'text-orange-400',  bg: 'bg-orange-500/5',  activeBg: 'bg-orange-500/12',  activeBorder: 'border-orange-500/60'  },
  pink:    { border: 'border-pink-400/20',    text: 'text-pink-400',    bg: 'bg-pink-500/5',    activeBg: 'bg-pink-500/12',    activeBorder: 'border-pink-400/60'    },
  green:   { border: 'border-green-500/20',   text: 'text-green-400',   bg: 'bg-green-500/5',   activeBg: 'bg-green-500/12',   activeBorder: 'border-green-500/60'   },
  slate:   { border: 'border-slate-400/20',   text: 'text-slate-400',   bg: 'bg-slate-500/5',   activeBg: 'bg-slate-500/12',   activeBorder: 'border-slate-400/60'   },
  blue:    { border: 'border-blue-400/20',    text: 'text-blue-400',    bg: 'bg-blue-500/5',    activeBg: 'bg-blue-500/12',    activeBorder: 'border-blue-400/60'    },
  yellow:  { border: 'border-neon-yellow/20', text: 'text-neon-yellow', bg: 'bg-neon-yellow/5', activeBg: 'bg-neon-yellow/12', activeBorder: 'border-neon-yellow/60' },
  neon:    { border: 'border-neon-pink/20',   text: 'text-neon-pink',   bg: 'bg-neon-pink/5',   activeBg: 'bg-neon-pink/12',   activeBorder: 'border-neon-pink/60'   },
};

function countByGame(guides: Article[], tag: string) {
  if (tag === 'all') return guides.length;
  return guides.filter(g => g.frontmatter.game_tag === tag).length;
}

export default function GuidesLayout({ locale, guides, allGuides, activeGame }: GuidesLayoutProps) {
  const t = useTranslations();
  const currentGame = activeGame ?? 'all';
  const gp = guidesPath(locale);

  const activeInfo = GTA_GAMES.find(g => g.tag === currentGame) ?? GTA_GAMES[0];
  const colors = COLOR_MAP[activeInfo.color];

  // Localised label for "All Guides" depending on locale
  const allGuidesLabel = t('sections.allGuides');
  const filterLabel = locale === 'tr' ? 'Oyuna Göre Filtrele'
    : locale === 'es' ? 'Filtrar por Juego'
    : locale === 'de' ? 'Nach Spiel filtern'
    : 'Filter by Game';

  const emptyLabel = locale === 'tr' ? 'Henüz rehber yok'
    : locale === 'es' ? 'Aún no hay guías'
    : locale === 'de' ? 'Noch keine Guides'
    : 'No guides yet';

  const emptySubLabel = locale === 'tr' ? 'Bu oyun için rehberler yakında eklenecek.'
    : locale === 'es' ? 'Se añadirán guías para este juego próximamente.'
    : locale === 'de' ? 'Guides für dieses Spiel werden bald hinzugefügt.'
    : 'Guides for this game will be added soon.';

  const backLabel = locale === 'tr' ? '← Tüm rehberleri gör'
    : locale === 'es' ? '← Ver todas las guías'
    : locale === 'de' ? '← Alle Guides anzeigen'
    : '← View all guides';

  const upcomingLabel = locale === 'tr' ? 'Yakında'
    : locale === 'es' ? 'Próximamente'
    : locale === 'de' ? 'Demnächst'
    : 'Coming Soon';

  const infoText = locale === 'tr' ? 'Rehberler gerçek oyun bilgileri içerir. GTA VI rehberleri oyun çıkışından sonra güncellenecektir.'
    : locale === 'es' ? 'Las guías contienen información real del juego. Las guías de GTA VI se actualizarán tras el lanzamiento.'
    : locale === 'de' ? 'Guides enthalten echte Spielinformationen. GTA VI Guides werden nach Release aktualisiert.'
    : 'Guides contain real game information. GTA VI guides will be updated after release.';

  return (
    <div className="pt-24 pb-20">
      {/* Header */}
      <div className="relative overflow-hidden mb-8 sm:mb-10">
        <div
          className="absolute inset-0 opacity-20"
          style={{ background: `radial-gradient(ellipse at 50% 0%, ${activeInfo.accent}44 0%, transparent 70%)` }}
          aria-hidden
        />
        <div className="absolute inset-0 grid-bg opacity-15 pointer-events-none" aria-hidden />
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 py-10 sm:py-14 text-center">
          <p className="font-mono text-xs tracking-[0.35em] uppercase mb-3" style={{ color: activeInfo.accent }}>
            GTAViceNews {t('nav.guides')}
          </p>
          <h1 className="font-display text-4xl sm:text-5xl md:text-6xl tracking-wide neon-text-yellow mb-3">
            {currentGame === 'all' ? t('sections.allGuides') : activeInfo.title}
          </h1>
          {activeInfo.subtitle && (
            <p className="font-mono text-sm text-ink-muted tracking-widest mb-1">{activeInfo.subtitle}</p>
          )}
          {activeInfo.year && (
            <p className="font-mono text-xs text-ink-dim tracking-widest">
              {activeInfo.year === 2026
                ? `2026 — ${upcomingLabel}`
                : `${activeInfo.year}`}
            </p>
          )}
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-col lg:flex-row gap-8">

          {/* Main */}
          <main className="flex-1 min-w-0">
            {guides.length === 0 ? (
              <div className="glass rounded-2xl border border-white/8 p-10 sm:p-16 text-center">
                <p className="text-4xl sm:text-5xl mb-4">🎮</p>
                <p className="font-display text-xl tracking-widest text-ink-muted mb-2">{emptyLabel}</p>
                <p className="font-mono text-xs text-ink-dim">{emptySubLabel}</p>
                <a
                  href={`/${locale}/${gp}`}
                  className="inline-block mt-6 font-mono text-xs text-neon-cyan hover:text-neon-yellow transition-colors"
                >
                  {backLabel}
                </a>
              </div>
            ) : (
              <ArticleGrid articles={guides} locale={locale} />
            )}
          </main>

          {/* Sidebar */}
          <aside className="lg:w-64 xl:w-72 shrink-0">
            <div className="sticky top-24">
              <p className="font-mono text-[0.65rem] tracking-[0.35em] uppercase text-ink-dim mb-4 px-1">
                {filterLabel}
              </p>

              <nav className="space-y-1.5" aria-label="Filter by game">
                {GTA_GAMES.map(game => {
                  const count = countByGame(allGuides, game.tag);
                  const isActive = currentGame === game.tag;
                  const c = COLOR_MAP[game.color];
                  const href = game.tag === 'all' ? `/${locale}/${gp}` : `/${locale}/${gp}?game=${game.tag}`;
                  const isUpcoming = game.year === 2026;
                  const gameTitle = game.tag === 'all'
                    ? allGuidesLabel
                    : game.title.replace('Grand Theft Auto ', 'GTA ');

                  return (
                    <a
                      key={game.tag}
                      href={href}
                      aria-current={isActive ? 'page' : undefined}
                      className={cn(
                        'group flex items-center gap-3 px-3.5 py-3 rounded-xl border transition-all duration-200',
                        isActive
                          ? `${c.activeBg} ${c.activeBorder}`
                          : `${c.bg} ${c.border} hover:${c.activeBg} hover:${c.activeBorder}`,
                      )}
                    >
                      <span
                        className={cn(
                          'shrink-0 w-9 h-9 rounded-lg flex items-center justify-center font-display text-xs font-bold border transition-all',
                          isActive ? `${c.activeBg} ${c.activeBorder}` : 'bg-white/5 border-white/10',
                        )}
                        style={isActive ? { color: game.accent } : {}}
                      >
                        {game.tag === 'all' ? (
                          <svg width="13" height="13" viewBox="0 0 14 14" fill="none">
                            <path d="M1 7h12M7 1v12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                          </svg>
                        ) : (
                          <span className={isActive ? '' : 'text-ink-dim'}>{game.logo}</span>
                        )}
                      </span>

                      <div className="flex-1 min-w-0">
                        <p className={cn(
                          'font-display text-sm tracking-wide leading-tight truncate transition-colors',
                          isActive ? c.text : 'text-ink-muted group-hover:text-ink',
                        )}>
                          {gameTitle}
                        </p>
                        {game.year && (
                          <p className="font-mono text-[0.55rem] text-ink-dim mt-0.5 tracking-widest">
                            {isUpcoming ? `${game.year} · ${upcomingLabel}` : `${game.year} · ${game.subtitle}`}
                          </p>
                        )}
                      </div>

                      {count > 0 && (
                        <span className={cn(
                          'shrink-0 font-mono text-[0.58rem] px-1.5 py-0.5 rounded-full border',
                          isActive
                            ? `${c.activeBg} ${c.activeBorder} ${c.text}`
                            : 'bg-white/5 border-white/10 text-ink-dim',
                        )}>
                          {count}
                        </span>
                      )}

                      {isUpcoming && count === 0 && (
                        <span className="shrink-0 font-mono text-[0.52rem] px-1.5 py-0.5 rounded border border-neon-pink/30 text-neon-pink bg-neon-pink/5">
                          {upcomingLabel}
                        </span>
                      )}
                    </a>
                  );
                })}
              </nav>

              <div className="mt-5 p-4 rounded-xl bg-bg-card border border-white/8">
                <p className="font-mono text-[0.58rem] text-ink-dim leading-relaxed tracking-wider">
                  {infoText}
                </p>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
