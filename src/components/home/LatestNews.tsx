import { useTranslations } from 'next-intl';
import ArticleCard from '@/components/article/ArticleCard';
import type { Article, Locale } from '@/types';

const NEWS_PATH: Record<Locale, string> = {
  en: '/en/news',
  tr: '/tr/haberler',
  es: '/es/noticias',
  de: '/de/nachrichten',
};

interface LatestNewsProps {
  articles: Article[];
  locale: Locale;
}

export default function LatestNews({ articles, locale }: LatestNewsProps) {
  const t = useTranslations();

  return (
    <section className="mb-12">
      <div className="flex items-center justify-between mb-6">
        <h2 className="font-display text-2xl sm:text-3xl tracking-widest uppercase neon-text-yellow reveal">
          {t('sections.latest')}
        </h2>
        <a
          href={NEWS_PATH[locale]}
          className="font-mono text-xs tracking-widest uppercase text-neon-cyan hover:text-neon-yellow transition-colors reveal"
        >
          {t('sections.allNews')} →
        </a>
      </div>

      {articles.length === 0 ? (
        <EmptyState t={t} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 gap-5">
          {articles.map((article, i) => (
            <ArticleCard
              key={article.frontmatter.slug}
              article={article}
              locale={locale}
              index={i}
            />
          ))}
        </div>
      )}
    </section>
  );
}

function EmptyState({ t }: { t: ReturnType<typeof useTranslations> }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center glass rounded-2xl">
      <span className="text-5xl mb-4" aria-hidden>📰</span>
      <p className="font-display text-xl tracking-widest uppercase text-ink-muted mb-2">
        {t('sections.noArticles')}
      </p>
      <p className="text-ink-dim text-sm">{t('sections.noArticlesText')}</p>
    </div>
  );
}
