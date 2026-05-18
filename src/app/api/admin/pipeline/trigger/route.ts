import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { researchTopic } from '@/lib/pipeline/research';
import { publishPipelineResults, getPipelineConfig, getTodayRunCount } from '@/lib/pipeline/publisher';

export async function POST() {
  // Verify caller is a logged-in admin
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Giriş gerekiyor' }, { status: 401 });

  const { data: profile } = await sb.from('profiles').select('is_admin').eq('id', user.id).single();
  if (!profile?.is_admin) return NextResponse.json({ error: 'Yetki yok' }, { status: 403 });

  const sbAdmin = createAdminClient();
  const config = await getPipelineConfig();

  if (!config.is_active) {
    return NextResponse.json({ message: 'Pipeline devre dışı' }, { status: 200 });
  }

  const todayCount = await getTodayRunCount();
  if (todayCount >= config.daily_limit) {
    return NextResponse.json({ message: `Günlük limit doldu (${todayCount}/${config.daily_limit})` }, { status: 429 });
  }

  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json({ error: 'OPENAI_API_KEY ayarlanmamış' }, { status: 500 });
  }

  const { data: run, error: runError } = await sbAdmin
    .from('pipeline_runs')
    .insert({ status: 'running', topics_searched: [] })
    .select('id')
    .single();

  if (runError || !run) {
    return NextResponse.json({ error: 'Run kaydı oluşturulamadı' }, { status: 500 });
  }

  const runId = run.id;

  try {
    const allTopics = [...config.news_topics, ...config.guide_topics];
    const dayIndex = new Date().getDay();
    const topic = allTopics[dayIndex % allTopics.length];

    const result = await researchTopic(topic);
    const { output, inputTokens, outputTokens, modelUsed } = result;

    const publishResult = await publishPipelineResults(
      runId,
      [output],
      config.auto_publish_min_confidence,
      config.auto_publish_source_quality,
    );

    await sbAdmin.from('pipeline_runs').update({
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
    await sbAdmin.from('pipeline_runs').update({
      status: 'failed',
      error_message: error.message,
      completed_at: new Date().toISOString(),
    }).eq('id', runId);
    return NextResponse.json({ error: error.message, runId }, { status: 500 });
  }
}
