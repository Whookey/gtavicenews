import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';

// GET /api/cron/status — Monitoring dashboard endpoint
export async function GET() {
  const sb = createAdminClient();
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

  const [articlesRes, runsRes, failedRunsRes] = await Promise.all([
    // Articles published in last 7 days
    sb.from('articles')
      .select('id, locale, game_key, category, confidence_score, created_at')
      .gte('created_at', sevenDaysAgo)
      .eq('status', 'published'),
    // Pipeline runs last 7 days
    sb.from('pipeline_runs')
      .select('id, status, game_key, auto_published, sent_to_review, input_tokens, output_tokens, started_at, completed_at, error_message')
      .gte('started_at', sevenDaysAgo)
      .order('started_at', { ascending: false }),
    // Failed runs
    sb.from('pipeline_runs')
      .select('id, game_key, error_message, started_at')
      .eq('status', 'failed')
      .gte('started_at', sevenDaysAgo),
  ]);

  const articles = articlesRes.data ?? [];
  const runs     = runsRes.data ?? [];
  const failed   = failedRunsRes.data ?? [];

  // Aggregate by locale
  const byLocale: Record<string, number> = {};
  articles.forEach((a: { locale: string }) => {
    byLocale[a.locale] = (byLocale[a.locale] ?? 0) + 1;
  });

  // Aggregate by game
  const byGame: Record<string, number> = {};
  articles.forEach((a: { game_key: string }) => {
    byGame[a.game_key ?? 'unknown'] = (byGame[a.game_key ?? 'unknown'] ?? 0) + 1;
  });

  // Aggregate by category
  const byCategory: Record<string, number> = {};
  articles.forEach((a: { category: string }) => {
    byCategory[a.category] = (byCategory[a.category] ?? 0) + 1;
  });

  // Average confidence score
  const scores = articles
    .map((a: { confidence_score: number | null }) => a.confidence_score)
    .filter((s): s is number => typeof s === 'number');
  const avgConfidence = scores.length > 0
    ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 100)
    : null;

  // Total tokens used
  const totalTokens = runs.reduce((sum: number, r: { input_tokens?: number; output_tokens?: number }) =>
    sum + (r.input_tokens ?? 0) + (r.output_tokens ?? 0), 0);

  return NextResponse.json({
    period: '7 days',
    articles: {
      total: articles.length,
      byLocale,
      byGame,
      byCategory,
      avgConfidenceScore: avgConfidence ? `${avgConfidence}%` : 'N/A',
    },
    pipeline: {
      totalRuns: runs.length,
      successfulRuns: runs.filter((r: { status: string }) => r.status === 'completed').length,
      failedRuns: failed.length,
      totalTokensUsed: totalTokens.toLocaleString(),
      autoPublished: runs.reduce((s: number, r: { auto_published?: number }) => s + (r.auto_published ?? 0), 0),
      sentToReview:  runs.reduce((s: number, r: { sent_to_review?: number })  => s + (r.sent_to_review  ?? 0), 0),
    },
    recentFailures: failed.slice(0, 5).map((r: { id: string; game_key: string; error_message: string; started_at: string }) => ({
      id: r.id,
      game: r.game_key,
      error: r.error_message,
      at: r.started_at,
    })),
    recentRuns: runs.slice(0, 10).map((r: { id: string; status: string; game_key: string; auto_published?: number; sent_to_review?: number; started_at: string }) => ({
      id: r.id,
      status: r.status,
      game: r.game_key,
      published: r.auto_published ?? 0,
      review: r.sent_to_review ?? 0,
      at: r.started_at,
    })),
  });
}
