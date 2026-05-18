import { createAdminClient } from '@/lib/supabase/admin';
import type { PipelineArticle, PipelineOutput } from './schema';

export interface PublishResult {
  autoPublished: number;
  sentToReview: number;
  runId: string;
}

// Confidence gate: determines if an article goes live or to review
function shouldAutoPublish(
  article: PipelineArticle,
  minConfidence: number,
  minSourceQuality: string,
): boolean {
  // Rumors and speculation always go to review
  if (article.trust_label === 'rumor' || article.trust_label === 'speculation') return false;

  // Must meet confidence threshold
  if (article.confidence_score < minConfidence) return false;

  // Must meet source quality threshold
  const qualityOrder = { high: 3, medium: 2, low: 1 };
  const articleQ = qualityOrder[article.source_quality] ?? 0;
  const requiredQ = qualityOrder[minSourceQuality as 'high' | 'medium' | 'low'] ?? 3;
  if (articleQ < requiredQ) return false;

  return true;
}

// Group articles by topic (same topic = same translation_group)
function groupByTopic(articles: PipelineArticle[]): Map<string, PipelineArticle[]> {
  const groups = new Map<string, PipelineArticle[]>();
  // Articles come in locale triplets (tr, es, de) for the same topic
  // Group by title similarity (first article title)
  for (let i = 0; i < articles.length; i += 3) {
    const group = articles.slice(i, i + 3);
    if (group.length > 0) {
      groups.set(`group_${i}`, group);
    }
  }
  return groups;
}

export async function publishPipelineResults(
  runId: string,
  outputs: PipelineOutput[],
  minConfidence: number,
  minSourceQuality: string,
): Promise<PublishResult> {
  const sb = createAdminClient();
  let autoPublished = 0;
  let sentToReview = 0;

  for (const output of outputs) {
    const groups = groupByTopic(output.articles);

    for (const [, articleGroup] of groups) {
      const translationGroupId = crypto.randomUUID();

      for (const article of articleGroup) {
        const autoPublish = shouldAutoPublish(article, minConfidence, minSourceQuality);
        const table = article.is_guide ? 'guides' : 'articles';

        // Build slug from title
        const slug = article.title
          .toLowerCase()
          .replace(/[^a-z0-9\s-]/g, '')
          .trim()
          .replace(/\s+/g, '-')
          .replace(/-+/g, '-')
          .slice(0, 80)
          + '-' + Date.now().toString(36);

        const baseRow = {
          translation_group: translationGroupId,
          locale: article.locale,
          slug,
          title: article.title,
          summary: article.summary,
          body_html: article.body_html,
          cover_url: article.cover_image_url ?? null,
          cover_alt: article.cover_alt ?? null,
          category: article.is_guide ? (article.category || 'beginner') : article.category,
          tags: article.tags,
          status: 'published',
          published_at: autoPublish ? new Date().toISOString() : null,
          pipeline_run_id: runId,
          confidence_score: article.confidence_score,
          source_quality: article.source_quality,
          review_status: autoPublish ? 'published' : 'pending',
          is_ai_generated: true,
        };

        const articleRow = article.is_guide
          ? ({
              ...baseRow,
              game_tag: article.game_tag ?? 'other',
              difficulty: article.difficulty ?? 'beginner',
            } as Record<string, unknown>)
          : ({
              ...baseRow,
              trust_label: article.trust_label,
              author_name: 'GTAViceNews AI',
            } as Record<string, unknown>);

        const { data: inserted, error } = await sb
          .from(table)
          .insert(articleRow)
          .select('id')
          .single();

        if (error) {
          console.error(`[Publisher] Failed to insert ${table} for ${article.locale}:`, error.message);
          continue;
        }

        // Insert sources
        if (inserted && article.sources.length > 0) {
          const sourcesTable = article.is_guide ? null : 'article_sources';
          if (sourcesTable) {
            await sb.from(sourcesTable).insert(
              article.sources.map((src, idx) => ({
                article_id: inserted.id,
                source_name: src.source_name,
                source_url: src.source_url,
                source_date: src.source_date ?? null,
                sort_order: idx,
              }))
            );
          }
        }

        if (autoPublish) autoPublished++;
        else sentToReview++;
      }
    }
  }

  return { autoPublished, sentToReview, runId };
}

export async function getPipelineConfig() {
  const sb = createAdminClient();
  const { data } = await sb.from('pipeline_config').select('*').single();
  return data ?? {
    is_active: true,
    daily_limit: 2,
    auto_publish_min_confidence: 0.82,
    auto_publish_source_quality: 'high',
    news_topics: ['GTA 6 news 2026'],
    guide_topics: ['GTA V tips beginners'],
  };
}

export async function getTodayRunCount(): Promise<number> {
  const sb = createAdminClient();
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const { count } = await sb
    .from('pipeline_runs')
    .select('*', { count: 'exact', head: true })
    .gte('started_at', today.toISOString())
    .neq('status', 'failed');
  return count ?? 0;
}
