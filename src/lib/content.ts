import { getCollection, type CollectionEntry } from 'astro:content';
import type { Locale, Section } from '../i18n/config';

const sectionToCollection: Record<Section, 'news' | 'guide'> = {
  news: 'news',
  guide: 'guide',
};

export async function getArticlesByLocale(
  section: Section,
  locale: Locale
): Promise<CollectionEntry<'news' | 'guide'>[]> {
  const collection = sectionToCollection[section];
  const all = await getCollection(collection);
  return all
    .filter((entry) => entry.data.locale === locale && !entry.data.draft)
    .sort((a, b) => b.data.publishedAt.getTime() - a.data.publishedAt.getTime());
}

export async function getLatestAcrossSections(
  locale: Locale,
  limit = 6
): Promise<Array<CollectionEntry<'news' | 'guide'> & { _section: Section }>> {
  const [news, guide] = await Promise.all([
    getCollection('news'),
    getCollection('guide'),
  ]);
  const all = [
    ...news
      .filter((entry) => entry.data.locale === locale && !entry.data.draft)
      .map((entry) => ({ ...entry, _section: 'news' as Section })),
    ...guide
      .filter((entry) => entry.data.locale === locale && !entry.data.draft)
      .map((entry) => ({ ...entry, _section: 'guide' as Section })),
  ];
  return all
    .sort((a, b) => b.data.publishedAt.getTime() - a.data.publishedAt.getTime())
    .slice(0, limit);
}

export async function getFeaturedArticle(locale: Locale): Promise<
  (CollectionEntry<'news' | 'guide'> & { _section: Section }) | null
> {
  const all = await getLatestAcrossSections(locale, 50);
  return all.find((entry) => entry.data.featured) || all[0] || null;
}

export function getArticleSection(entry: CollectionEntry<'news' | 'guide'>): Section {
  return (entry.collection === 'guide' ? 'guide' : 'news') as Section;
}
