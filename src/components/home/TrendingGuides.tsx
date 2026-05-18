import { useTranslations } from 'next-intl';
import { formatDate } from '@/lib/utils';
import type { Article, Locale } from '@/types';

const GUIDES_PATH: Record<Locale, string> = {
  en: '/en/guides',
  tr: '/tr/rehber',
  es: '/es/guia',
  de: '/de/leitfaden',
};

interface TrendingGuidesProps {
  guides: Article[];
  locale: Locale;
}

export default function TrendingGuides({ guides, locale }: TrendingGuidesProps) {
  const t = useTranslations();

  return (
    <section className="mb-12">
      <div className="flex items-center justify-between mb-6">
        <h2 className="font-display text-xl sm:text-2xl tracking-widest uppercase neon-text-pink reveal">
          {t('sections.trendingGuides')}
        </h2>
        <a
          href={GUIDES_PATH[locale]}
          className="font-mono text-xs tracking-widest uppercase text-neon-cyan hover:text-neon-yellow transition-colors reveal"
        >
          {t('sections.allGuides')} →
        </a>
      </div>

      <div className="flex flex-col gap-3">
        {guides.map((guide, i) => (
          <GuideRow key={guide.frontmatter.slug} guide={guide} locale={locale} index={i} t={t} />
        ))}
      </div>
    </section>
  );
}

function GuideRow({
  guide,
  locale,
  index,
  t,
}: {
  guide: Article;
  locale: Locale;
  index: number;
  t: ReturnType<typeof useTranslations>;
}) {
  const href = `${GUIDES_PATH[locale]}/${guide.frontmatter.slug}`;

  return (
    <a
      href={href}
      className="group flex items-start gap-4 p-4 rounded-xl bg-bg-card border border-white/8 hover:border-neon-pink/30 transition-all duration-300 hover:-translate-y-0.5 reveal"
      style={{ transitionDelay: `${index * 0.08}s` }}
    >
      <span className="flex-shrink-0 w-8 h-8 rounded-lg bg-neon-pink/10 border border-neon-pink/20 flex items-center justify-center font-display text-sm text-neon-pink">
        {index + 1}
      </span>
      <div className="flex-1 min-w-0">
        <h3 className="font-display text-sm tracking-wide text-ink group-hover:neon-text-yellow transition-all duration-200 truncate">
          {guide.frontmatter.title}
        </h3>
        <div className="flex items-center gap-2 mt-1 font-mono text-[0.6rem] text-ink-dim">
          <time dateTime={guide.frontmatter.publishedAt}>
            {formatDate(guide.frontmatter.publishedAt, locale, 'dd MMM yyyy')}
          </time>
          <span aria-hidden>·</span>
          <span>{guide.readingTime} {t('sections.readTime')}</span>
        </div>
      </div>
    </a>
  );
}
