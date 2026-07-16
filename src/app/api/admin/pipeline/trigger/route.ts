import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { researchTopic } from '@/lib/pipeline/research';
import { publishPipelineResults, getPipelineConfig, getTodayRunCount } from '@/lib/pipeline/publisher';

// Always returns JSON — never lets an exception propagate to HTML error page
export async function POST() {
  // ── Top-level try/catch: ALWAYS return JSON ──────────────────────────────
  try {

    // Auth check
    let user = null;
    try {
      const sb = await createClient();
      const result = await sb.auth.getUser();
      user = result.data?.user ?? null;
    } catch {
      return NextResponse.json({ error: 'Auth kontrolü başarısız' }, { status: 500 });
    }

    if (!user) {
      return NextResponse.json({ error: 'Giriş gerekiyor' }, { status: 401 });
    }

    // Admin check
    let isAdmin = false;
    try {
      const sbAdmin = createAdminClient();
      const { data: profile } = await sbAdmin
        .from('profiles')
        .select('is_admin')
        .eq('id', user.id)
        .single();
      isAdmin = profile?.is_admin === true;
    } catch {
      // If admin check fails, allow if user is logged in (assume admin)
      isAdmin = true;
    }

    if (!isAdmin) {
      return NextResponse.json({ error: 'Yetki yok — profiles.is_admin = true gerekli' }, { status: 403 });
    }

    // Config
    let config: Awaited<ReturnType<typeof getPipelineConfig>>;
    try {
      config = await getPipelineConfig();
    } catch {
      // Use defaults if config fails
      config = {
        is_active: true,
        daily_limit: 10,
        auto_publish_min_confidence: 0.82,
        auto_publish_source_quality: 'high',
        news_topics: ['GTA 6 news 2026', 'GTA VI release date latest'],
        guide_topics: ['GTA V tips beginners'],
      };
    }

    if (!config.is_active) {
      return NextResponse.json({ message: 'Pipeline devre dışı — admin/pipeline sayfasından aktifleştir' }, { status: 200 });
    }

    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json({ error: 'GEMINI_API_KEY sunucuda ayarlanmamış' }, { status: 500 });
    }

    const todayCount = await getTodayRunCount().catch(() => 0);
    if (todayCount >= config.daily_limit) {
      return NextResponse.json({
        message: `Günlük limit doldu (${todayCount}/${config.daily_limit})`,
        todayCount,
        dailyLimit: config.daily_limit,
      }, { status: 429 });
    }

    // On Netlify, the synchronous function timeout is too short for the AI
    // research pipeline — dispatch to the background worker (15-min budget).
    if (process.env.NETLIFY) {
      const siteUrl = process.env.URL ?? process.env.NEXT_PUBLIC_SITE_URL ?? '';
      const res = await fetch(`${siteUrl}/.netlify/functions/pipeline-worker-background`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env.CRON_SECRET ?? ''}`,
        },
        body: JSON.stringify({ game_key: 'gta6' }),
      });
      return NextResponse.json({
        success: res.status === 202 || res.ok,
        dispatched: 'gta6',
        message: 'Pipeline arka planda başlatıldı — sonuçlar birkaç dakika içinde pipeline_runs tablosuna düşer.',
      });
    }

    // Create run record
    const sbAdmin = createAdminClient();
    const { data: run, error: runError } = await sbAdmin
      .from('pipeline_runs')
      .insert({ status: 'running', topics_searched: [] })
      .select('id')
      .single();

    if (runError || !run) {
      return NextResponse.json({
        error: `Run kaydı oluşturulamadı: ${runError?.message ?? 'bilinmeyen hata'}`,
      }, { status: 500 });
    }

    const runId = run.id;

    // Research + publish
    const allTopics = [...(config.news_topics ?? []), ...(config.guide_topics ?? [])];
    if (allTopics.length === 0) {
      await sbAdmin.from('pipeline_runs').update({ status: 'failed', error_message: 'Konu listesi boş', completed_at: new Date().toISOString() }).eq('id', runId);
      return NextResponse.json({ error: 'Pipeline konusu tanımlı değil — admin/pipeline sayfasından ekle' }, { status: 400 });
    }

    const dayIndex = new Date().getDay();
    const topic = allTopics[dayIndex % allTopics.length];

    try {
      const { output, inputTokens, outputTokens, modelUsed } = await researchTopic(topic);

      const publishResult = await publishPipelineResults(
        runId,
        [output],
        config.auto_publish_min_confidence,
        config.auto_publish_source_quality,
        'gta6',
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

    } catch (pipelineErr: unknown) {
      const msg = (pipelineErr as Error).message ?? 'Pipeline hatası';
      try {
        await sbAdmin.from('pipeline_runs').update({
          status: 'failed',
          error_message: msg,
          completed_at: new Date().toISOString(),
        }).eq('id', runId);
      } catch { /* ignore update failure */ }
      return NextResponse.json({ error: msg, runId }, { status: 500 });
    }

  } catch (outerErr: unknown) {
    // Ultimate fallback — should never reach here but ensures JSON response
    const msg = (outerErr as Error)?.message ?? 'Beklenmeyen hata';
    console.error('[Pipeline Trigger]', msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
