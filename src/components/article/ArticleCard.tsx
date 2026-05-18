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
    release: 'yellow', news: 'pink', leaks: 'cyan',
    gameplay: 'pink', characters: 'yellow', map: 'cyan', guides: 'ghost',
  };
  return map[category?.toLowerCase()] ?? 'ghost';
}

function PlaceholderImage({ category, gameTag }: { category: string; gameTag?: string }) {
  const GAME_LABELS_LOCAL: Record<string, string> = {
    gta_vi: 'GTA VI', gta_v: 'GTA V', gta_iv: 'GTA IV',
    san_andreas: 'San Andreas', vice_city: 'Vice City',
    liberty_city: 'Liberty City', gta_iii: 'GTA III', other: 'GTA',
  };
  const gradients: Record<string, string> = {
    release: 'from-neon-yellow/20 to-neon-pink/20',
    news: 'from-neon-pink/20 to-neon-purple/40',
    leaks: 'from-neon-cyan/20 to-neon-purple/40',
    gameplay: 'from-neon-pink/15 to-bg-card',
    characters: 'from-neon-yellow/15 to-bg-card',
    map: 'from-neon-cyan/15 to-bg-card',
  };
  const gradient = gradients[category?.toLowerCase()] ?? 'from-neon-purple/20 to-bg-card';

  const icons: Record<string, string> = {
    release: '🗓️', news: '📰', leaks: '🔓',
    gameplay: '🎮', characters: '👤', map: '🗺️', guides: '📖',
  };
  const icon = icons[category?.toLowerCase()] ?? '🎮';

  // Vice City skyline SVG as placeholder
  return (
    <div className={`w-full h-full flex flex-col items-center justify-center bg-gradient-to-br ${gradient} relative overflow-hidden`}>
      <div className="absolute inset-0 grid-bg opacity-20" />
      <div
        className="absolute bottom-0 left-0 right-0 h-1/2 opacity-30"
        style={{
          background: 'linear-gradient(to top, rgba(255,125,102,0.3), transparent)',
          clipPath: 'polygon(0 100%,0 60%,5% 60%,5% 40%,10% 40%,10% 55%,15% 55%,15% 30%,20% 30%,20% 50%,25% 50%,25% 35%,30% 35%,30% 20%,35% 20%,35% 50%,40% 50%,40% 35%,45% 35%,45% 45%,50% 45%,50% 15%,55% 15%,55% 45%,60% 45%,60% 30%,65% 30%,65% 55%,70% 55%,70% 25%,75% 25%,75% 50%,80% 50%,80% 35%,85% 35%,85% 60%,90% 60%,90% 45%,95% 45%,95% 55%,100% 55%,100% 100%)',
        }}
      />
      <span className="text-4xl opacity-40 relative z-10" aria-hidden>{icon}</span>
      {gameTag && gameTag !== 'other' && (
        <span className="font-display text-xs tracking-widest text-ink-dim/60 mt-2 relative z-10 uppercase">
          {GAME_LABELS_LOCAL[gameTag] ?? gameTag}
        </span>
      )}
    </div>
  );
}
