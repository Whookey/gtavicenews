import { getFeaturedArticle, getLatestAcrossSections } from '@/lib/content';
import FeaturedSection from './FeaturedSection';
import LatestNews from './LatestNews';
import type { Locale } from '@/types';

export default async function HomepageContent({ locale }: { locale: Locale }) {
  const [featured, latest] = await Promise.all([
    getFeaturedArticle(locale),
    getLatestAcrossSections(locale, 4),
  ]);

  const latestNews = latest.filter(a => a.section === 'news');
  if (!featured && latestNews.length === 0) return null;

  return (
    <section className="py-12 sm:py-16 border-t border-white/6">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {featured && <FeaturedSection article={featured} locale={locale} />}
        {latestNews.length > 0 && <LatestNews articles={latestNews} locale={locale} />}
      </div>
    </section>
  );
}
