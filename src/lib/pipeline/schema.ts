import { z } from 'zod';
import { repairHtml } from '@/lib/html-repair';

export const PipelineSourceSchema = z.object({
  source_name: z.string().min(1),
  source_url: z.string().url(),
  source_date: z.string().optional(),
});

export const PipelineArticleSchema = z.object({
  locale: z.enum(['en', 'tr', 'es', 'de']),
  title: z.string().min(5).max(200),
  summary: z.string().min(20).max(400),
  // Model arada bir kapanis etiketini dusuruyor ve sema yalnizca uzunluga
  // bakiyordu. Onarim burada, semanin icinde: boylece govdeyi kullanan
  // hicbir kod yolu bu adimi atlayamaz.
  body_html: z.string().min(100).transform((html) => repairHtml(html).html),
  category: z.enum([
    'official_news', 'rumors', 'leaks', 'theories', 'gameplay_analysis',
    'characters', 'locations', 'vehicles', 'weapons', 'rockstar_history',
    'community', 'guides', 'easter_eggs', 'opinion',
  ]),
  tags: z.array(z.string()).default([]),
  trust_label: z.enum(['official', 'trusted_source', 'rumor', 'speculation']),
  confidence_score: z.number().min(0).max(1),
  source_quality: z.enum(['high', 'medium', 'low']),
  sources: z.array(PipelineSourceSchema).min(1),
  cover_image_url: z.string().url().optional(),
  cover_alt: z.string().optional(),
  // For guides
  game_tag: z.enum(['gta_vi', 'gta_v', 'gta_iv', 'san_andreas', 'vice_city', 'liberty_city', 'gta_iii', 'other']).optional(),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
  is_guide: z.boolean().default(false),
});

export const PipelineOutputSchema = z.object({
  search_queries_used: z.array(z.string()).default([]),
  topic: z.string(),
  articles: z.array(PipelineArticleSchema),
});

export type PipelineSource  = z.infer<typeof PipelineSourceSchema>;
export type PipelineArticle = z.infer<typeof PipelineArticleSchema>;
export type PipelineOutput  = z.infer<typeof PipelineOutputSchema>;
