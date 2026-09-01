import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/config/site';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/api/',
          // Search result pages are per-query URLs with no unique value; a
          // crawler let loose on them generates unlimited thin pages.
          '/*/search',
          '/*?q=',
        ],
      },
      {
        // Crawl-delay for the aggressive SEO crawlers. They provide nothing to
        // this site and, during a launch spike, their traffic competes with
        // readers for the same function capacity.
        userAgent: ['AhrefsBot', 'SemrushBot', 'MJ12bot', 'DotBot', 'PetalBot'],
        crawlDelay: 10,
      },
    ],
    sitemap: [`${SITE_URL}/sitemap.xml`, `${SITE_URL}/news-sitemap.xml`],
    host: SITE_URL,
  };
}
