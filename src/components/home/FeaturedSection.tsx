import { useTranslations } from 'next-intl';
import { formatDate } from '@/lib/utils';
import { Badge } from '@/components/ui/Badge';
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

interface FeaturedSectionProps {
  article: Article;
  locale: Locale;
}

export default function FeaturedSection({ article, locale }: FeaturedSectionProps) {
  const t = useTranslations();
  const { frontmatter, readingTime, section } = article;

  const basePath = section === 'news' ? NEWS_PATH[locale] : GUIDES_PATH[locale];
  const href = `${basePath}/${frontmatter.slug}`;

  return (
    <section className="mb-12" aria-label={t('sections.featured')}>
      <div className="flex items-center gap-3 mb-6 reveal">
        <span className="h-px flex-1 bg-neon-gradient opacity-40" />
        <h2 className="font-display text-sm tracking-[0.35em] uppercase text-neon-yellow">
          {t('sections.featured')}
        </h2>
        <span className="h-px flex-1 bg-neon-gradient opacity-40" />
      </div>

      <a
        href={href}
        className="group relative grid grid-cols-1 lg:grid-cols-2 gap-0 rounded-[1.5rem] overflow-hidden card-news reveal block"
      >
        {/* Image */}
        <div className="relative overflow-hidden aspect-[16/9] lg:aspect-auto lg:min-h-[340px] bg-bg-card">
          {frontmatter.cover ? (
            <img
              src={frontmatter.cover}
              alt={frontmatter.title}
              className="card-image w-full h-full object-cover"
              loading="eager"
              width={800}
              height={450}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-neon-purple/30 to-bg-card">
              <span className="text-8xl opacity-20" aria-hidden>🎮</span>
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-r from-transparent to-bg/80 hidden lg:block" />
          <div className="absolute inset-0 bg-gradient-to-t from-bg/80 to-transparent lg:hidden" />
          <div className="absolute top-4 left-4 flex gap-2">
            <Badge variant="yellow">{t('sections.featured')}</Badge>
            <Badge variant="pink">{frontmatter.category}</Badge>
          </div>
        </div>

        {/* Content */}
        <div className="flex flex-col justify-center p-6 sm:p-8 lg:p-10">
          <div className="flex items-center gap-3 mb-4 font-mono text-xs text-ink-dim">
            <time dateTime={frontmatter.publishedAt}>
              {formatDate(frontmatter.publishedAt, locale)}
            </time>
            <span aria-hidden>·</span>
            <span>{readingTime} {t('sections.readTime')}</span>
          </div>

          <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl tracking-wide text-ink group-hover:neon-text-yellow transition-all duration-300 mb-4 leading-tight">
            {frontmatter.title}
          </h2>

          <p className="text-ink-muted text-sm sm:text-base leading-relaxed mb-6 line-clamp-3">
            {frontmatter.description}
          </p>

          <div className="flex items-center gap-3">
            <span className="btn-neon text-sm px-5 py-2.5">
              {t('sections.readMore')}
            </span>
            <span className="text-ink-muted text-xs font-mono">
              {frontmatter.author}
            </span>
          </div>
        </div>
      </a>
    </section>
  );
}
