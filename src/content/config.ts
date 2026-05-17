import { defineCollection, z } from 'astro:content';

const articleSchema = z.object({
  title: z.string().min(8).max(120),
  description: z.string().min(50).max(220),
  publishedAt: z.coerce.date(),
  updatedAt: z.coerce.date().optional(),
  author: z.string().default('GTAViceNews Team'),
  category: z.string(),
  tags: z.array(z.string()).default([]),
  cover: z.string().optional(),
  coverAlt: z.string().optional(),
  featured: z.boolean().default(false),
  draft: z.boolean().default(false),
  locale: z.enum(['tr', 'es', 'de']),
  slug: z.string(),
  // Equivalent slugs in other locales for hreflang generation.
  translations: z
    .object({
      tr: z.string().optional(),
      es: z.string().optional(),
      de: z.string().optional(),
    })
    .optional(),
  keywords: z.array(z.string()).default([]),
  views: z.number().int().nonnegative().optional(),
});

export const collections = {
  news: defineCollection({ type: 'content', schema: articleSchema }),
  guide: defineCollection({ type: 'content', schema: articleSchema }),
};
