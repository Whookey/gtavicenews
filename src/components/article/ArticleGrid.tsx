import { useTranslations } from 'next-intl';
import ArticleCard from './ArticleCard';
import type { Article, Locale } from '@/types';

interface ArticleGridProps {
  articles: Article[];
  locale: Locale;
}

export default function ArticleGrid({ articles, locale }: ArticleGridProps) {
  const t = useTranslations();

  if (articles.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center glass rounded-2xl">
        <span className="text-6xl mb-4" aria-hidden>📰</span>
        <p className="font-display text-2xl tracking-widest uppercase text-ink-muted mb-2">
          {t('sections.noArticles')}
        </p>
        <p className="text-ink-dim">{t('sections.noArticlesText')}</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
      {articles.map((article, i) => (
        <ArticleCard
          key={article.frontmatter.slug}
          article={article}
          locale={locale}
          featured={i === 0}
          index={i}
          className={i === 0 ? 'sm:col-span-2 lg:col-span-1' : ''}
        />
      ))}
    </div>
  );
}
