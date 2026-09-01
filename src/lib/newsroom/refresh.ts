/**
 * Content refresh — updating what we already published.
 *
 * Two triggers, one mechanism:
 *
 *   1. A published story gains new signals. Rockstar confirms what we reported
 *      as a rumour; a price appears; a date moves.
 *   2. An article's decay horizon passes. Anything asserting a release date, a
 *      price or a platform list is re-examined on a schedule, because those
 *      facts rot and a stale one costs more trust than the article ever earned.
 *
 * Either way the existing article is revised in place. Its URL, its rankings
 * and its inbound links survive, and the previous text is kept as a revision
 * so a bad update can be rolled back (#43, #100, #138, #164).
 */

import { createAdminClient } from '../supabase/admin';
import { completeJSON } from '../ai/provider';
import { retrieveAll } from './retrieve';
import { runQC } from './qc';
import { reviseArticle, decayHorizon, type SourceRecord } from './publish';
import { PROMPT_VERSIONS } from './prompts';
import { enqueue } from './jobs';
import { logInfo, logWarn, errMessage } from './log';
import { revalidateForArticle } from './revalidate';

interface ArticleRow {
  id: string;
  story_id: string | null;
  locale: string;
  title: string;
  standfirst: string | null;
  summary: string;
  body_html: string;
  content_type: string;
  confirmation: string;
  game_key: string | null;
  translation_group: string;
  revision: number;
  published_at: string | null;
}

interface RefreshOutput {
  changed: boolean;
  title?: string;
  standfirst?: string;
  body_html?: string;
  change_note?: string;
  confirmation?: string;
}

const REFRESH_SCHEMA = {
  type: 'object',
  required: ['changed'],
  properties: {
    changed: { type: 'boolean' },
    title: { type: 'string' },
    standfirst: { type: 'string' },
    body_html: { type: 'string' },
    change_note: { type: 'string' },
    confirmation: { type: 'string', enum: ['confirmed', 'reported', 'unconfirmed', 'speculation'] },
  },
} as const;

export interface RefreshResult {
  status: 'revised' | 'unchanged' | 'skipped';
  revision?: number;
  note?: string;
}

export async function refreshArticle(articleId: string, reason: string): Promise<RefreshResult> {
  const sb = createAdminClient();

  const { data, error } = await sb
    .from('articles')
    .select('id, story_id, locale, title, standfirst, summary, body_html, content_type, confirmation, game_key, translation_group, revision, published_at')
    .eq('id', articleId)
    .is('deleted_at', null)
    .single();

  if (error || !data) return { status: 'skipped', note: `article not found: ${error?.message}` };
  const article = data as ArticleRow;

  // Only the canonical language is reasoned over; translations are re-derived
  // from it, so refreshing them independently would let the languages drift.
  if (article.locale !== 'en') return { status: 'skipped', note: 'not the canonical locale' };

  const material = await gatherNewMaterial(article);
  if (material.sources.length === 0) {
    // Nothing new to say. Push the horizon out so this does not re-run daily,
    // and record that the facts were checked — "verified today, unchanged" is
    // a real editorial outcome worth showing readers.
    await sb.from('articles').update({
      last_verified_at: new Date().toISOString(),
      decay_due_at: decayHorizon(article.content_type, article.title),
    }).eq('id', articleId);
    return { status: 'unchanged', note: 'no new source material' };
  }

  const { data: updated } = await completeJSON<RefreshOutput>({
    task: 'write',
    system: `You are updating a published news article with new information.

Rules:
- Preserve everything still accurate. This is an edit, not a rewrite.
- Integrate the new information where it belongs in the existing structure.
- If the new sources CONFIRM something the article reported as unconfirmed,
  update the wording to match, and say who confirmed it.
- If the new sources CONTRADICT the article, state the correction explicitly
  in the text rather than quietly deleting the old claim.
- If the new material adds nothing the article does not already say, return
  changed: false. That is the correct and common answer — do not manufacture
  a change to look useful.
- Never invent. Only what the new sources state.
- Keep the same HTML structure and the same voice.`,
    prompt: `CURRENT ARTICLE
Title: ${article.title}
Standfirst: ${article.standfirst ?? article.summary}
Current confirmation level: ${article.confirmation}
Published: ${article.published_at}

BODY:
${article.body_html}

NEW SOURCE MATERIAL (retrieved ${new Date().toISOString()})
${material.text}

Reason this refresh was triggered: ${reason}

Return JSON only.`,
    schema: REFRESH_SCHEMA as unknown as Record<string, unknown>,
    maxTokens: 10_000,
    temperature: 0.4,
    promptVersion: PROMPT_VERSIONS.refresh,
    refId: articleId,
  });

  if (!updated.changed || !updated.body_html) {
    await sb.from('articles').update({
      last_verified_at: new Date().toISOString(),
      decay_due_at: decayHorizon(article.content_type, article.title),
    }).eq('id', articleId);
    return { status: 'unchanged', note: 'no material change' };
  }

  const qc = runQC({
    title: updated.title ?? article.title,
    standfirst: updated.standfirst ?? article.standfirst ?? article.summary,
    bodyHtml: updated.body_html,
    contentType: article.content_type,
    confirmation: updated.confirmation ?? article.confirmation,
    sourceUrls: material.sources.map(s => s.url),
  });

  // A failed update leaves the published article exactly as it was. That is
  // the important property: a bad refresh must never be able to damage a good
  // article.
  if (!qc.ok) {
    await logWarn('refresh', 'refresh rejected by QC, article left unchanged', {
      errors: qc.errors, title: article.title,
    }, articleId);
    return { status: 'skipped', note: `QC: ${qc.errors.join('; ')}` };
  }

  const revision = await reviseArticle({
    articleId,
    title: updated.title,
    standfirst: updated.standfirst,
    summary: updated.standfirst,
    bodyHtml: qc.cleanHtml,
    confirmation: updated.confirmation,
    changeNote: updated.change_note ?? reason,
    provenance: {
      prompt_version: PROMPT_VERSIONS.refresh,
      refreshed_at: new Date().toISOString(),
      trigger: reason,
      new_sources: material.sources.map(s => s.url),
    },
    addSources: material.sources,
    decayDueAt: decayHorizon(article.content_type, updated.title ?? article.title),
  });

  if (article.story_id) {
    await sb.from('stories').update({ status: 'published' }).eq('id', article.story_id);
  }

  // Translations are re-derived so the languages do not drift apart. Deleting
  // the stale ones first makes translateArticle's "which are missing" check
  // regenerate exactly the ones that need it.
  await sb.from('articles').delete()
    .eq('translation_group', article.translation_group)
    .neq('locale', 'en');

  await enqueue('translate_article', { articleId }, {
    idempotencyKey: `translate:${articleId}:r${revision}`,
    priority: 55,
  });

  const { data: slugRow } = await sb.from('articles').select('slug').eq('id', articleId).single();
  if (slugRow?.slug) await revalidateForArticle(article.locale, slugRow.slug as string);

  await logInfo('refresh', `updated "${article.title.slice(0, 60)}" to r${revision}`, {
    note: updated.change_note, sources: material.sources.length,
  }, articleId);

  return { status: 'revised', revision, note: updated.change_note };
}

/** New source text published since the article was last verified. */
async function gatherNewMaterial(article: ArticleRow): Promise<{ text: string; sources: SourceRecord[] }> {
  const sb = createAdminClient();
  const sources: SourceRecord[] = [];
  const chunks: string[] = [];

  const { data: existingSources } = await sb
    .from('article_sources').select('source_url').eq('article_id', article.id);
  const known = new Set((existingSources ?? []).map(r => r.source_url as string));

  let signals: Array<{ url: string; title: string; summary: string | null; author: string | null; source_key: string; published_at: string | null; raw: { tier?: string; reliability?: number } }> = [];

  if (article.story_id) {
    const { data } = await sb
      .from('signals')
      .select('url, title, summary, author, source_key, published_at, raw')
      .eq('story_id', article.story_id)
      .order('published_at', { ascending: false })
      .limit(12);
    signals = (data ?? []) as typeof signals;
  }

  const fresh = signals.filter(s => !known.has(s.url));
  if (fresh.length === 0) return { text: '', sources: [] };

  const retrieved = await retrieveAll(fresh.map(s => s.url));
  const byUrl = new Map(retrieved.map(r => [r.url, r]));

  for (const signal of fresh) {
    const got = byUrl.get(signal.url);
    const text = got?.ok ? got.text : (signal.summary ?? '');
    if (text.length < 150) continue;

    const publisher = got?.ok ? got.publisher : (signal.author ?? signal.source_key);
    chunks.push(`--- ${publisher} (${signal.published_at ?? 'undated'}) ---\n${text.slice(0, 5000)}`);

    if (got?.ok) {
      sources.push({
        name: publisher,
        url: got.finalUrl,
        publisher,
        sourceType: signal.raw?.tier ?? 'community',
        publishedAt: signal.published_at,
        retrievedAt: new Date().toISOString(),
      });
    }
    if (chunks.length >= 4) break;
  }

  return { text: chunks.join('\n\n'), sources };
}

/**
 * Queue rechecks for articles whose facts are due for re-examination.
 *
 * Ordered by traffic, so the pages readers actually land on are corrected
 * first rather than in publication order (#138).
 */
export async function queueDecayedArticles(limit = 6): Promise<number> {
  const sb = createAdminClient();

  const { data } = await sb
    .from('articles')
    .select('id, title, view_count, decay_due_at')
    .eq('locale', 'en')
    .eq('status', 'published')
    .is('deleted_at', null)
    .not('decay_due_at', 'is', null)
    .lte('decay_due_at', new Date().toISOString())
    .order('view_count', { ascending: false })
    .limit(limit);

  let queued = 0;
  for (const article of data ?? []) {
    const id = await enqueue('refresh_article',
      { articleId: article.id, reason: 'decay horizon reached' },
      {
        // Day-stamped so a decayed article is rechecked at most once a day
        // however often the cron fires.
        idempotencyKey: `decay:${article.id}:${new Date().toISOString().slice(0, 10)}`,
        priority: 35,
      },
    );
    if (id) queued++;
  }

  if (queued > 0) await logInfo('refresh', `queued ${queued} decayed articles`);
  return queued;
}

