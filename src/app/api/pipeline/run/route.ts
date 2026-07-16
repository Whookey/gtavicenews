import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { researchTopic } from '@/lib/pipeline/research';
import { publishPipelineResults, getPipelineConfig, getTodayRunCount } from '@/lib/pipeline/publisher';

// Protect endpoint: only cron scheduler or admin (with secret) can trigger
function isAuthorized(req: NextRequest): boolean {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = req.headers.get('authorization');

  // Netlify scheduled function sends this header
  if (req.headers.get('x-netlify-scheduled') === 'true') return true;

  // Manual trigger from admin panel
  if (cronSecret && authHeader === `Bearer ${cronSecret}`) return true;

  return false;
}

export async function POST(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const sb = createAdminClient();
  const config = await getPipelineConfig();

  if (!config.is_active) {
    return NextResponse.json({ message: 'Pipeline is disabled' }, { status: 200 });
  }

  // Check daily limit
  const todayCount = await getTodayRunCount();
  if (todayCount >= config.daily_limit) {
    return NextResponse.json({
      message: `Daily limit reached (${todayCount}/${config.daily_limit})`,
    }, { status: 429 });
  }

  // Check Gemini key
  if (!process.env.GEMINI_API_KEY) {
    return NextResponse.json({ error: 'GEMINI_API_KEY not configured' }, { status: 500 });
  }

  // Create run record
  const { data: run, error: runError } = await sb
    .from('pipeline_runs')
    .insert({ status: 'running', topics_searched: [] })
    .select('id')
    .single();

  if (runError || !run) {
    return NextResponse.json({ error: 'Failed to create run record' }, { status: 500 });
  }

  const runId = run.id;

  try {
    // Select topics: alternate news and guides
    const allTopics = [...config.news_topics, ...config.guide_topics];
    // Pick one topic per run to control cost (rotate based on day of week)
    const dayIndex = new Date().getDay();
    const topic = allTopics[dayIndex % allTopics.length];

    console.log(`[Pipeline] Run ${runId} — topic: "${topic}"`);

    // Research the topic
    const result = await researchTopic(topic);
    const { output, inputTokens, outputTokens, modelUsed } = result;

    console.log(`[Pipeline] Model: ${modelUsed}, articles: ${output.articles.length}, tokens: ${inputTokens}+${outputTokens}`);

    // Publish results
    const publishResult = await publishPipelineResults(
      runId,
      [output],
      config.auto_publish_min_confidence,
      config.auto_publish_source_quality,
    );

    // Update run record
    await sb.from('pipeline_runs').update({
      status: 'completed',
      topics_searched: [topic],
      articles_found: output.articles.length,
      auto_published: publishResult.autoPublished,
      sent_to_review: publishResult.sentToReview,
      input_tokens: inputTokens,
      output_tokens: outputTokens,
      completed_at: new Date().toISOString(),
    }).eq('id', runId);

    return NextResponse.json({
      success: true,
      runId,
      topic,
      modelUsed,
      articlesFound: output.articles.length,
      autoPublished: publishResult.autoPublished,
      sentToReview: publishResult.sentToReview,
      tokens: { input: inputTokens, output: outputTokens },
    });

  } catch (err: unknown) {
    const error = err as Error;
    console.error(`[Pipeline] Run ${runId} failed:`, error.message);

    await sb.from('pipeline_runs').update({
      status: 'failed',
      error_message: error.message,
      completed_at: new Date().toISOString(),
    }).eq('id', runId);

    return NextResponse.json({ error: error.message, runId }, { status: 500 });
  }
}

export async function GET() {
  const sb = createAdminClient();
  const { data: runs } = await sb
    .from('pipeline_runs')
    .select('*')
    .order('started_at', { ascending: false })
    .limit(10);

  const { data: config } = await sb.from('pipeline_config').select('*').single();
  const todayCount = await getTodayRunCount();

  return NextResponse.json({ runs, config, todayCount });
}
