import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { getCollection } from 'astro:content';

export async function GET(context: APIContext) {
  const allNews = await getCollection('news');
  const allGuides = await getCollection('guide');
  const items = [...allNews, ...allGuides]
    .filter((entry) => entry.data.locale === 'de' && !entry.data.draft)
    .sort((a, b) => b.data.publishedAt.getTime() - a.data.publishedAt.getTime())
    .map((entry) => ({
      title: entry.data.title,
      pubDate: entry.data.publishedAt,
      description: entry.data.description,
      link:
        entry.collection === 'guide'
          ? `/de/leitfaden/${entry.data.slug}`
          : `/de/nachrichten/${entry.data.slug}`,
      categories: [entry.data.category, ...entry.data.tags],
      author: entry.data.author,
    }));

  return rss({
    title: 'GTAViceNews — GTA 6 News & Guides',
    description: 'Die neuesten Nachrichten, Leaks und detaillierte Guides zu GTA 6.',
    site: context.site ?? 'https://gtavicenews.com',
    items,
    customData: '<language>de-DE</language>',
  });
}
