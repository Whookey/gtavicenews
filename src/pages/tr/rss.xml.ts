import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { getCollection } from 'astro:content';

export async function GET(context: APIContext) {
  const allNews = await getCollection('news');
  const allGuides = await getCollection('guide');
  const items = [...allNews, ...allGuides]
    .filter((entry) => entry.data.locale === 'tr' && !entry.data.draft)
    .sort((a, b) => b.data.publishedAt.getTime() - a.data.publishedAt.getTime())
    .map((entry) => ({
      title: entry.data.title,
      pubDate: entry.data.publishedAt,
      description: entry.data.description,
      link:
        entry.collection === 'guide'
          ? `/tr/rehber/${entry.data.slug}`
          : `/tr/haberler/${entry.data.slug}`,
      categories: [entry.data.category, ...entry.data.tags],
      author: entry.data.author,
    }));

  return rss({
    title: 'GTAViceNews — GTA 6 Haberleri & Rehberleri',
    description: 'GTA 6 hakkında en güncel haberler, sızıntılar ve derinlemesine rehberler.',
    site: context.site ?? 'https://gtavicenews.com',
    items,
    customData: '<language>tr-TR</language>',
  });
}
