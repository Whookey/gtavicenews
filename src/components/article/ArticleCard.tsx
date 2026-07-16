'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { formatDate } from '@/lib/utils';
import { Badge } from '@/components/ui/Badge';
import { TrustBadge } from '@/components/ui/TrustBadge';
import { cn } from '@/lib/utils';
import type { Article, Locale } from '@/types';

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

const GAME_LABELS: Record<string, string> = {
  gta_vi: 'GTA VI', gta_v: 'GTA V', gta_iv: 'GTA IV',
  san_andreas: 'San Andreas', vice_city: 'Vice City',
  liberty_city: 'Liberty City', gta_iii: 'GTA III', other: 'GTA',
};

interface ArticleCardProps {
  article: Article;
  locale: Locale;
  featured?: boolean;
  index?: number;
  className?: string;
}

export default function ArticleCard({
  article,
  locale,
  featured = false,
  index = 0,
  className,
}: ArticleCardProps) {
  const t = useTranslations();
  const { frontmatter, readingTime, section } = article;
  const [imgError, setImgError] = useState(false);

  const basePath = section === 'news' ? NEWS_PATH[locale] : GUIDES_PATH[locale];
  const href = `${basePath}/${frontmatter.slug}`;
  const categoryColor = getCategoryColor(frontmatter.category);
  const gameLabel = frontmatter.game_tag ? GAME_LABELS[frontmatter.game_tag] : null;

  return (
    <a
      href={href}
      className={cn('card-news group block reveal', featured && 'featured-card', className)}
      style={{ transitionDelay: `${index * 0.07}s` }}
    >
      {/* Cover image */}
      <div className="relative overflow-hidden aspect-[16/9] bg-bg-card">
        {frontmatter.cover && !imgError ? (
          <>
            <img
              src={frontmatter.cover}
              alt={frontmatter.coverAlt ?? frontmatter.title}
              className="card-image w-full h-full object-cover"
              loading={index < 2 ? 'eager' : 'lazy'}
              width={800}
              height={450}
              onError={() => setImgError(true)}
            />
            {/* Image gradient overlay for text readability */}
            <div className="absolute inset-0 bg-gradient-to-t from-bg/90 via-bg/20 to-transparent" />
          </>
        ) : (
          <PlaceholderImage category={frontmatter.category} gameTag={frontmatter.game_tag} />
        )}

        {/* Badges row */}
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          {section === 'guides' && gameLabel ? (
            <Badge variant="cyan">{gameLabel}</Badge>
          ) : (
            <Badge variant={categoryColor}>{frontmatter.category}</Badge>
          )}
          {frontmatter.trust_label && frontmatter.trust_label !== 'trusted_source' && (
            <TrustBadge label={frontmatter.trust_label} compact />
          )}
        </div>

        {/* Featured star */}
        {featured && (
          <div className="absolute top-3 right-3">
            <Badge variant="yellow">⭐ Featured</Badge>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-4 sm:p-5">
        <h3
          className={cn(
            'font-display tracking-wide text-ink group-hover:neon-text-yellow transition-all duration-300 mb-2 leading-tight',
            featured ? 'text-xl sm:text-2xl' : 'text-lg',
          )}
        >
          {frontmatter.title}
        </h3>

        <p className="text-ink-muted text-sm leading-relaxed line-clamp-2 mb-4">
          {frontmatter.description}
        </p>

        {/* Meta */}
        <div className="flex items-center gap-3 text-ink-dim text-xs font-mono">
          <time dateTime={frontmatter.publishedAt}>
            {formatDate(frontmatter.publishedAt, locale)}
          </time>
          <span aria-hidden>·</span>
          <span>{readingTime} {t('sections.readTime')}</span>
          {frontmatter.views && (
            <>
              <span aria-hidden>·</span>
              <span>{frontmatter.views.toLocaleString()} {t('sections.views')}</span>
            </>
          )}
        </div>
      </div>
    </a>
  );
}

function getCategoryColor(category: string): 'yellow' | 'pink' | 'cyan' | 'ghost' {
  const map: Record<string, 'yellow' | 'pink' | 'cyan' | 'ghost'> = {
    // legacy values (kept for content published before the taxonomy expanded)
    release: 'yellow', news: 'pink', leaks: 'cyan', gameplay: 'pink', map: 'cyan',
    // current taxonomy
    official_news: 'pink', rumors: 'cyan', theories: 'yellow', gameplay_analysis: 'pink',
    characters: 'yellow', locations: 'cyan', vehicles: 'pink', weapons: 'pink',
    rockstar_history: 'ghost', community: 'ghost', guides: 'ghost', easter_eggs: 'yellow', opinion: 'ghost',
  };
  return map[category?.toLowerCase()] ?? 'ghost';
}

function PlaceholderImage({ category }: { category: string; gameTag?: string }) {
  const cat = category?.toLowerCase() ?? '';

  // Per-category accent color & sky tone
  const accentMap: Record<string, { accent: string; sky: string; label: string }> = {
    // legacy values (kept for content published before the taxonomy expanded)
    release:    { accent: '#ffd37a', sky: 'rgba(255,211,122,0.18)', label: 'RELEASE' },
    news:       { accent: '#ff7d66', sky: 'rgba(255,125,102,0.16)', label: 'NEWS' },
    gameplay:   { accent: '#ff7d66', sky: 'rgba(255,125,102,0.14)', label: 'GAMEPLAY' },
    map:        { accent: '#5df2ff', sky: 'rgba(93,242,255,0.12)',  label: 'MAP' },
    // current taxonomy
    official_news:     { accent: '#ff7d66', sky: 'rgba(255,125,102,0.16)', label: 'OFFICIAL NEWS' },
    rumors:             { accent: '#5df2ff', sky: 'rgba(93,242,255,0.14)', label: 'RUMORS' },
    leaks:              { accent: '#5df2ff', sky: 'rgba(93,242,255,0.14)', label: 'LEAKS' },
    theories:           { accent: '#a78bfa', sky: 'rgba(167,139,250,0.16)', label: 'THEORY' },
    gameplay_analysis:  { accent: '#ff7d66', sky: 'rgba(255,125,102,0.14)', label: 'GAMEPLAY' },
    characters:         { accent: '#ffd37a', sky: 'rgba(255,211,122,0.14)', label: 'CHARACTERS' },
    locations:          { accent: '#5df2ff', sky: 'rgba(93,242,255,0.12)', label: 'LOCATIONS' },
    vehicles:           { accent: '#f97316', sky: 'rgba(249,115,22,0.16)', label: 'VEHICLES' },
    weapons:             { accent: '#f97316', sky: 'rgba(249,115,22,0.16)', label: 'WEAPONS' },
    rockstar_history:   { accent: '#94a3b8', sky: 'rgba(148,163,184,0.14)', label: 'HISTORY' },
    community:          { accent: '#22c55e', sky: 'rgba(34,197,94,0.14)', label: 'COMMUNITY' },
    guides:             { accent: '#a78bfa', sky: 'rgba(167,139,250,0.14)', label: 'GUIDE' },
    easter_eggs:        { accent: '#ff2d78', sky: 'rgba(255,45,120,0.16)', label: 'EASTER EGG' },
    opinion:            { accent: '#94a3b8', sky: 'rgba(148,163,184,0.12)', label: 'OPINION' },
  };
  const { accent, sky, label } = accentMap[cat] ?? { accent: '#5df2ff', sky: 'rgba(93,242,255,0.12)', label: 'GTA VI' };

  return (
    <div
      className="w-full h-full relative overflow-hidden"
      style={{ background: `linear-gradient(170deg, #07121e 0%, #0c1c2c 40%, #0a1520 100%)` }}
      aria-hidden
    >
      {/* Ambient sky glow */}
      <div
        className="absolute inset-0"
        style={{ background: `radial-gradient(ellipse at 50% 0%, ${sky} 0%, transparent 65%)` }}
      />

      {/* Grid texture */}
      <div
        className="absolute inset-0 opacity-10"
        style={{
          backgroundImage: `linear-gradient(rgba(93,242,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,125,102,0.4) 1px, transparent 1px)`,
          backgroundSize: '40px 40px',
        }}
      />

      {/* Compact SVG skyline */}
      <svg
        className="absolute bottom-0 left-0 right-0 w-full"
        viewBox="0 0 400 100"
        preserveAspectRatio="xMidYMax slice"
        style={{ height: '55%' }}
      >
        <defs>
          <linearGradient id={`ph-bld-${cat}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0d1e2e" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#060e18" stopOpacity="1" />
          </linearGradient>
        </defs>
        <path
          d="M0,100 L0,72 L8,72 L8,58 L14,58 L14,48 L18,48 L18,40 L22,40 L22,48 L26,48 L26,58 L32,58 L32,65 L40,65 L40,52 L46,52 L46,42 L50,42 L50,35 L54,35 L54,42 L58,42 L58,52 L66,52 L66,62 L74,62 L74,48 L80,48 L80,38 L84,38 L84,30 L88,30 L88,38 L92,38 L92,48 L100,48 L100,58 L110,58 L110,44 L116,44 L116,34 L120,34 L120,26 L124,26 L124,34 L128,34 L128,44 L136,44 L136,54 L146,54 L146,42 L152,42 L152,32 L156,32 L156,24 L160,24 L160,32 L164,32 L164,42 L172,42 L172,54 L182,54 L182,40 L188,40 L188,30 L192,30 L192,22 L196,22 L196,30 L200,30 L200,40 L208,40 L208,52 L218,52 L218,38 L224,38 L224,28 L228,28 L228,20 L232,20 L232,28 L236,28 L236,38 L244,38 L244,50 L254,50 L254,38 L260,38 L260,28 L264,28 L264,20 L268,20 L268,28 L272,28 L272,38 L280,38 L280,50 L290,50 L290,60 L300,60 L300,48 L306,48 L306,36 L310,36 L310,28 L314,28 L314,36 L318,36 L318,48 L326,48 L326,60 L336,60 L336,70 L350,70 L350,60 L360,60 L360,70 L374,70 L374,78 L400,78 L400,100 Z"
          fill={`url(#ph-bld-${cat})`}
        />
        {/* Window lights */}
        <g fill={accent} opacity="0.35">
          <rect x="16" y="43" width="3" height="4" rx="0.5"/>
          <rect x="52" y="37" width="3" height="4" rx="0.5"/>
          <rect x="86" y="32" width="3" height="4" rx="0.5"/>
          <rect x="122" y="28" width="3" height="4" rx="0.5"/>
          <rect x="158" y="26" width="3" height="4" rx="0.5"/>
          <rect x="194" y="24" width="3" height="4" rx="0.5"/>
          <rect x="230" y="22" width="3" height="4" rx="0.5"/>
          <rect x="266" y="22" width="3" height="4" rx="0.5"/>
          <rect x="312" y="30" width="3" height="4" rx="0.5"/>
        </g>
      </svg>

      {/* Horizon glow */}
      <div
        className="absolute left-0 right-0"
        style={{
          bottom: '50%',
          height: '24px',
          background: `radial-gradient(ellipse at 50% 100%, ${accent}22 0%, transparent 70%)`,
          filter: 'blur(6px)',
        }}
      />

      {/* GTA VI logotype */}
      <div className="absolute inset-0 flex flex-col items-center justify-center pb-8">
        <span
          className="font-display text-3xl tracking-[0.18em] leading-none select-none"
          style={{ color: accent, textShadow: `0 0 20px ${accent}60, 0 0 40px ${accent}28` }}
        >
          GTA VI
        </span>
        <span
          className="font-mono text-[0.5rem] tracking-[0.4em] uppercase mt-1.5 select-none"
          style={{ color: `${accent}80` }}
        >
          {label}
        </span>
      </div>

      {/* Bottom fade */}
      <div
        className="absolute bottom-0 left-0 right-0 h-8"
        style={{ background: 'linear-gradient(to bottom, transparent, #060e18)' }}
      />
    </div>
  );
}
