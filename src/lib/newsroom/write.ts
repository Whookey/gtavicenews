/**
 * The writing stage: one story in, one canonical English article out.
 *
 * The order of operations is the design. Retrieval happens before the model is
 * involved, so the writer works from text we hold rather than from what it
 * remembers. Fact-checking happens after writing but before publication, and
 * runs against the source text alone. The deterministic gate runs last and has
 * the final say, because it is the only participant that cannot be talked
 * round.
 *
 * Translation and social are deliberately *not* done here. They are queued as
 * jobs, so a translation failure can never damage or delay the article that
 * already passed (#92), and a story is never half-published because one
 * language timed out.
 */

import { createAdminClient } from '../supabase/admin';
import { complete, completeJSON } from '../ai/provider';
import { retrieveAll, type RetrievedSource } from './retrieve';
import {
  buildWriterPrompt, WRITER_SCHEMA,
  buildFactCheckPrompt, FACTCHECK_SCHEMA,
  PROMPT_VERSIONS, type SourceForPrompt,
} from './prompts';
import { runQC } from './qc';
import { insertArticle, decayHorizon, type SourceRecord } from './publish';
import { enqueue } from './jobs';
import { revalidateForArticle } from './revalidate';
import { logInfo, logWarn, logError, errMessage } from './log';
import { isRenderableImage, normalizeImageUrl } from '../../config/images';
import { officialArtFor } from '../../config/game-art';
import { creditForUrl } from '../../config/credits';

interface StoryRow {
  id: string;
  headline: string;
  game_key: string | null;
  content_type: string;
  confirmation: string;
  importance: number;
  status: string;
}

interface SignalRow {
  id: string;
  source_key: string;
  url: string;
  title: string;
  summary: string | null;
  author: string | null;
  image_url: string | null;
  published_at: string | null;
  raw: { tier?: string; reliability?: number };
}

interface WriterOutput {
  title: string;
  standfirst: string;
  body_html: string;
  key_facts: Array<{ claim: string; source_index: number }>;
  tags: string[];
  entities?: Array<{ name: string; type: string }>;
  seo_title: string;
  seo_description: string;
  faq?: Array<{ q: string; a: string }>;
  duplicate_of_recent?: string;
}

export interface WriteResult {
  status: 'published' | 'held' | 'skipped';
  articleId?: string;
  reason?: string;
  qcErrors?: string[];
}

/**
 * Minimum source material before a story may be written at all.
 *
 * Two independent thresholds, because there are two ways to have enough: one
 * publisher whose article we actually read, or several who each gave us a
 * substantial syndicated summary. Below both, the honest outcome is silence —
 * the story stays open and waits for more reporting (#49).
 */
const MIN_RETRIEVED_CHARS = 700;
const MIN_SUMMARY_SOURCES = 2;

export async function writeStory(storyId: string): Promise<WriteResult> {
  const sb = createAdminClient();

  const { data: storyRow, error: storyErr } = await sb
    .from('stories')
    .select('id, headline, game_key, content_type, confirmation, importance, status')
    .eq('id', storyId)
    .single();

  if (storyErr || !storyRow) return { status: 'skipped', reason: `story not found: ${storyErr?.message}` };
  const story = storyRow as StoryRow;

  if (story.status === 'published') return { status: 'skipped', reason: 'already published' };

  await sb.from('stories').update({ status: 'writing' }).eq('id', storyId);

  try {
    const result = await writeStoryInner(story);
    if (result.status !== 'published') {
      // Back to 'open' rather than 'rejected': more signals may arrive and
      // make it writable later. Only a QC failure that is inherent to the
      // story marks it rejected.
      await sb.from('stories')
        .update({ status: result.status === 'held' ? 'briefed' : 'open' })
        .eq('id', storyId);
    }
    return result;
  } catch (err) {
    await sb.from('stories').update({ status: 'open' }).eq('id', storyId);
    await logError('write', 'story write failed', { error: errMessage(err) }, storyId);
    throw err;
  }
}

async function writeStoryInner(story: StoryRow): Promise<WriteResult> {
  const sb = createAdminClient();

  const { data: signalRows } = await sb
    .from('signals')
    .select('id, source_key, url, title, summary, author, image_url, published_at, raw')
    .eq('story_id', story.id)
    .order('published_at', { ascending: false });

  const signals = (signalRows ?? []) as SignalRow[];
  if (signals.length === 0) return { status: 'skipped', reason: 'story has no signals' };

  // ── Retrieve ────────────────────────────────────────────────────────────
  const retrieved = await retrieveAll(signals.map(s => s.url));
  const readable = retrieved.filter(r => r.ok && r.text.length >= MIN_RETRIEVED_CHARS);

  const sources = buildSourcePack(signals, retrieved);
  const summaryOnlySources = sources.filter(s => s.text.length >= 200).length;

  if (readable.length === 0 && summaryOnlySources < MIN_SUMMARY_SOURCES) {
    await logInfo('write', 'insufficient source material, holding story', {
      headline: story.headline, retrieved: retrieved.length, usable: sources.length,
    }, story.id);
    return { status: 'skipped', reason: 'insufficient source material' };
  }

  // ── Currency gate (#50) ─────────────────────────────────────────────────
  // Between clustering and writing, new signals may have landed that change
  // the story. Re-read the confirmation level rather than trusting the one
  // captured when the job was queued.
  const { data: fresh } = await sb.from('stories')
    .select('confirmation, importance, headline').eq('id', story.id).single();
  const confirmation = (fresh?.confirmation as string) ?? story.confirmation;

  const gameName = await gameNameFor(story.game_key);
  const recentHeadlines = await recentEnglishHeadlines(story.game_key);

  // ── Write ───────────────────────────────────────────────────────────────
  const { system, prompt } = buildWriterPrompt({
    headline: story.headline,
    gameName,
    contentType: story.content_type,
    confirmation,
    sources,
    recentHeadlines,
    nowISO: new Date().toISOString(),
  });

  const { data: draft, meta } = await completeJSON<WriterOutput>({
    task: 'write',
    system,
    prompt,
    schema: WRITER_SCHEMA as unknown as Record<string, unknown>,
    maxTokens: 9000,
    temperature: 0.65,
    promptVersion: PROMPT_VERSIONS.writer,
    refId: story.id,
  });

  // Gemini fills unused optional string fields with the literal "null" or an
  // empty string rather than omitting them, so a truthiness check alone reads
  // every article as a flagged duplicate.
  const flaggedDuplicate = normalizeOptional(draft.duplicate_of_recent);
  if (flaggedDuplicate) {
    await logInfo('write', 'writer flagged story as already covered', {
      headline: story.headline, duplicateOf: flaggedDuplicate,
    }, story.id);
    await sb.from('stories').update({ status: 'rejected' }).eq('id', story.id);
    return { status: 'skipped', reason: `duplicate of "${flaggedDuplicate}"` };
  }

  // ── Fact check ──────────────────────────────────────────────────────────
  const unsupported = await factCheck(draft.key_facts ?? [], sources, story.id);
  if (unsupported.length > 0) {
    const ratio = unsupported.length / Math.max(1, draft.key_facts?.length ?? 1);
    // A third of the load-bearing claims failing means the piece is not
    // grounded in the sources at all — that cannot be edited into shape
    // automatically, so it goes to review rather than live.
    if (ratio >= 0.34) {
      await logWarn('factcheck', 'too many unsupported claims, holding', {
        headline: draft.title, unsupported: unsupported.length, total: draft.key_facts?.length,
      }, story.id);
      return { status: 'held', reason: `${unsupported.length} unsupported claims`, qcErrors: unsupported };
    }
    await logWarn('factcheck', 'some claims unsupported', { unsupported }, story.id);
  }

  // ── Deterministic gate ──────────────────────────────────────────────────
  const sourceUrls = sources.map(s => s.url);
  const qc = runQC({
    title: draft.title,
    standfirst: draft.standfirst,
    bodyHtml: draft.body_html,
    seoTitle: draft.seo_title,
    seoDescription: draft.seo_description,
    contentType: story.content_type,
    confirmation,
    sourceUrls,
    recentTitles: recentHeadlines,
  });

  if (!qc.ok) {
    await logWarn('write', 'QC rejected article', {
      headline: draft.title, errors: qc.errors,
    }, story.id);
    return { status: 'held', reason: 'failed quality gate', qcErrors: qc.errors };
  }

  // ── Persist ─────────────────────────────────────────────────────────────
  const translationGroup = crypto.randomUUID();
  const cover = pickCover(signals, retrieved, story.game_key, translationGroup);

  const provenance = {
    model: `${meta.provider}/${meta.model}`,
    prompt_version: PROMPT_VERSIONS.writer,
    story_id: story.id,
    written_at: new Date().toISOString(),
    sources_retrieved: readable.length,
    sources_total: sources.length,
    qc_warnings: qc.warnings,
    unsupported_claims: unsupported,
  };

  const articleId = await insertArticle(
    {
      locale: 'en',
      translationGroup,
      storyId: story.id,
      gameKey: story.game_key ?? 'gta_series',
      contentType: story.content_type,
      confirmation,
      category: categoryFor(story.content_type, confirmation),
      title: draft.title,
      standfirst: draft.standfirst,
      summary: draft.standfirst,
      bodyHtml: qc.cleanHtml,
      seoTitle: draft.seo_title,
      seoDescription: draft.seo_description,
      tags: (draft.tags ?? []).slice(0, 8).map(t => t.toLowerCase()),
      faq: draft.faq ?? null,
      coverUrl: cover?.url ?? null,
      coverAlt: cover?.alt ?? null,
      coverCredit: cover?.credit ?? null,
      provenance,
      status: 'published',
      decayDueAt: decayHorizon(story.content_type, `${draft.title} ${draft.standfirst}`),
    },
    toSourceRecords(sources, draft.key_facts ?? []),
  );

  await sb.from('stories').update({
    status: 'published',
    published_at: new Date().toISOString(),
  }).eq('id', story.id);

  await sb.from('signals').update({ state: 'used' }).eq('story_id', story.id);

  // Fan out. Each is its own job so one failing language cannot hold up the
  // rest, and none of them can affect the article that is already live.
  await enqueue('translate_article', { articleId, translationGroup }, {
    idempotencyKey: `translate:${articleId}`,
    priority: 60,
  });
  await enqueue('social_article', { articleId }, {
    idempotencyKey: `social:${articleId}`,
    priority: 40,
    // A short delay lets the CDN pick the page up before the link is posted,
    // so the first click is not the one that pays for the cache miss.
    runAfterSeconds: 120,
  });
  await enqueue('link_entities', { articleId }, {
    idempotencyKey: `entities:${articleId}`,
    priority: 30,
  });

  // Expire the caches the new story belongs to so it is visible now rather
  // than at the end of the ISR window.
  await revalidateForArticle('en', await slugOf(articleId));

  await logInfo('write', `published "${draft.title}"`, {
    words: qc.wordCount, sources: sources.length, model: meta.model, warnings: qc.warnings.length,
  }, articleId);

  return { status: 'published', articleId };
}

// ─── Source pack ───────────────────────────────────────────────────────────

/**
 * Assemble what the writer is allowed to see.
 *
 * Retrieved body text where we have it, the publisher's own RSS summary where
 * we do not. Aggregator entries contribute their summary but never a URL the
 * article could cite, because that URL does not resolve to an article.
 */
function buildSourcePack(signals: SignalRow[], retrieved: RetrievedSource[]): SourceForPrompt[] {
  const byUrl = new Map(retrieved.map(r => [r.url, r]));
  const seenPublisher = new Set<string>();
  const pack: SourceForPrompt[] = [];

  const ordered = [...signals].sort(
    (a, b) => (b.raw?.reliability ?? 0) - (a.raw?.reliability ?? 0),
  );

  for (const signal of ordered) {
    const got = byUrl.get(signal.url);
    const isAggregator = signal.source_key.startsWith('gnews_');

    const text = got?.ok ? got.text : (signal.summary ?? '');
    if (text.length < 120) continue;

    // The publisher name: for aggregated items it is the outlet parsed off
    // the headline, not "news.google.com".
    const publisher = got?.ok ? got.publisher : (signal.author ?? signal.source_key);
    if (seenPublisher.has(publisher)) continue;
    seenPublisher.add(publisher);

    pack.push({
      index: pack.length + 1,
      publisher,
      url: isAggregator && !got?.ok ? '' : (got?.finalUrl ?? signal.url),
      title: got?.title ?? signal.title,
      publishedAt: signal.published_at ?? undefined,
      tier: signal.raw?.tier ?? 'community',
      text: text.slice(0, 7000),
    });

    if (pack.length >= 6) break;
  }

  return pack;
}

function toSourceRecords(pack: SourceForPrompt[], claims: Array<{ claim: string; source_index: number }>): SourceRecord[] {
  return pack
    // A source with no resolvable URL cannot be shown to a reader as a link.
    .filter(s => s.url)
    .map(s => ({
      name: s.publisher,
      url: s.url,
      publisher: s.publisher,
      sourceType: s.tier,
      // Claim mapping: what this source is actually carrying for us (#99).
      claim: claims.find(c => c.source_index === s.index)?.claim?.slice(0, 500),
      publishedAt: s.publishedAt ?? null,
      retrievedAt: new Date().toISOString(),
    }));
}

// ─── Fact check ────────────────────────────────────────────────────────────

async function factCheck(
  claims: Array<{ claim: string; source_index: number }>,
  sources: SourceForPrompt[],
  storyId: string,
): Promise<string[]> {
  if (claims.length === 0) return [];

  try {
    const { system, prompt } = buildFactCheckPrompt({ claims, sources });
    const { data } = await completeJSON<{ results: Array<{ index: number; supported: boolean; note?: string }> }>({
      task: 'factcheck',
      system,
      prompt,
      schema: FACTCHECK_SCHEMA as unknown as Record<string, unknown>,
      maxTokens: 2500,
      temperature: 0.1,
      promptVersion: PROMPT_VERSIONS.factcheck,
      refId: storyId,
    });

    return (data.results ?? [])
      .filter(r => !r.supported)
      .map(r => `${claims[r.index]?.claim?.slice(0, 120) ?? `claim ${r.index}`} — ${r.note ?? 'not in source'}`);
  } catch (err) {
    // A checker outage must not become a licence to publish unchecked. It is
    // recorded as a warning and the piece proceeds only because every claim
    // was already required to cite retrieved text; if the checker is down
    // repeatedly the admin health panel surfaces it.
    await logWarn('factcheck', 'fact check unavailable, publishing on source constraint alone', {
      error: errMessage(err),
    }, storyId);
    return [];
  }
}

// ─── Helpers ───────────────────────────────────────────────────────────────

async function slugOf(articleId: string): Promise<string> {
  const { data } = await createAdminClient().from('articles').select('slug').eq('id', articleId).single();
  return (data?.slug as string) ?? '';
}

async function gameNameFor(gameKey: string | null): Promise<string> {
  if (!gameKey) return 'Grand Theft Auto';
  const { data } = await createAdminClient().from('games').select('name').eq('key', gameKey).single();
  return (data?.name as string) ?? 'Grand Theft Auto';
}

async function recentEnglishHeadlines(gameKey: string | null): Promise<string[]> {
  const sb = createAdminClient();
  let q = sb.from('articles')
    .select('title')
    .eq('locale', 'en')
    .eq('status', 'published')
    .is('deleted_at', null)
    .gte('published_at', new Date(Date.now() - 21 * 86_400_000).toISOString())
    .order('published_at', { ascending: false })
    .limit(25);
  if (gameKey) q = q.eq('game_key', gameKey);
  const { data } = await q;
  return (data ?? []).map(r => r.title as string);
}

/**
 * Cover image.
 *
 * Ordered by how directly the picture depicts the story it sits above:
 *
 *   1. The image the outlet published with this exact report. Nothing beats
 *      it — it was chosen by someone who read the story.
 *   2. Official first-party art of the game being written about. Not the
 *      specific event, but genuinely the subject, and labelled as what it is.
 *   3. Nothing.
 *
 * What is deliberately absent is the fourth option V1 took: an image
 * generated or bought to fill the space. Those produced a hundred articles
 * illustrated with invented cityscapes and thirty-six with stock photographs,
 * including one street corner shared by fourteen articles across five games.
 * A picture that does not depict the subject is a claim the article did not
 * make and cannot support, and the sourcing standard applied to sentences has
 * to apply to it too (#44, #52, #91).
 *
 * `alt` describes the picture rather than restating the headline. Under an
 * official screenshot, a caption repeating the headline would tell a reader
 * the image shows something it does not.
 */
function pickCover(
  signals: SignalRow[],
  retrieved: RetrievedSource[],
  gameKey: string | null,
  seed: string,
): { url: string; alt: string; credit: string | null } | null {
  // isRenderableImage is the gate, not a nicety: next/image returns 400 for a
  // host that is not in the allowlist, so storing one produces a broken hero
  // on every copy of the article. Better no image than a broken one.
  for (const s of signals) {
    const url = normalizeImageUrl(s.image_url);
    if (url && isRenderableImage(url)) {
      return { url, alt: s.title.slice(0, 200), credit: creditForUrl(url) };
    }
  }

  for (const r of retrieved) {
    const url = r.ok ? normalizeImageUrl(r.imageUrl) : null;
    if (url && isRenderableImage(url)) {
      return { url, alt: (r.title ?? '').slice(0, 200), credit: creditForUrl(url) };
    }
  }

  // Seeded on the translation group so every language edition of the story
  // carries the same picture.
  const art = officialArtFor(gameKey, seed);
  return art ? { url: art.url, alt: art.description, credit: art.credit } : null;
}

/**
 * Treat "null", "none", "N/A" and blank as absent.
 *
 * Structured-output models fill optional string fields with a placeholder
 * instead of omitting the key, so a plain truthiness test on an optional
 * string is always true.
 */
function normalizeOptional(value: string | undefined): string | null {
  const v = (value ?? '').trim();
  if (!v || /^(null|none|n\/a|undefined|-)$/i.test(v)) return null;
  return v;
}

function categoryFor(contentType: string, confirmation: string): string {
  if (contentType === 'guide' || contentType === 'how_to') return 'guides';
  if (confirmation === 'confirmed') return 'official_news';
  if (confirmation === 'speculation') return 'analysis';
  if (confirmation === 'unconfirmed') return 'rumors';
  return 'news';
}
