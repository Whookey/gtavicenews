import { useTranslations } from 'next-intl';
import ArticleCard from './ArticleCard';
import type { Article, Locale } from '@/types';

interface RelatedArticlesProps {
  articles: Article[];
  locale: Locale;
}

export default function RelatedArticles({ articles, locale }: RelatedArticlesProps) {
  const t = useTranslations();

  return (
    <section>
      <div className="flex items-center gap-4 mb-8">
        <span className="h-px flex-1 bg-neon-gradient opacity-30" />
        <h2 className="font-display text-xl tracking-widest uppercase neon-text-yellow">
          {t('sections.relatedArticles')}
        </h2>
        <span className="h-px flex-1 bg-neon-gradient opacity-30" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {articles.map((article, i) => (
          <ArticleCard
            key={article.frontmatter.slug}
            article={article}
            locale={locale}
            index={i}
          />
        ))}
      </div>
    </section>
  );
}
