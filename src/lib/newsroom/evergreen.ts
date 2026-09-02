/**
 * The evergreen and content-gap engine.
 *
 * News decays; guides do not. "How big is the GTA 6 map" will be searched
 * every day for years, and nothing in a news pipeline will ever write it,
 * because no feed will ever announce it. This is the half of the site that
 * grows search traffic between events (#16, #17, #140).
 *
 * Two inputs feed the same backlog:
 *   * a seeded topical map, so the GTA VI launch cluster exists before launch
 *     day rather than being started on it (#80)
 *   * a gap analysis over what the site already has, so coverage holes and
 *     weak clusters surface on their own (#17)
 *
 * Unlike the news path there is no external event to source from, so these are
 * written from the site's own body of reporting plus whatever the monitor has
 * collected on the subject. A topic with nothing behind it is not written.
 */

import { createAdminClient } from '../supabase/admin';
import { completeJSON } from '../ai/provider';
import { runQC } from './qc';
import { insertArticle, decayHorizon } from './publish';
import { enqueue } from './jobs';
import { logInfo, logWarn } from './log';
import { lengthTarget } from '../../config/site';
import { isRenderableImage } from '../../config/images';
import { officialArtFor } from '../../config/game-art';

const EVERGREEN_SCHEMA = {
  type: 'object',
  required: ['title', 'standfirst', 'body_html', 'seo_title', 'seo_description', 'tags'],
  properties: {
    title: { type: 'string' },
    standfirst: { type: 'string' },
    body_html: { type: 'string' },
    seo_title: { type: 'string' },
    seo_description: { type: 'string' },
    tags: { type: 'array', items: { type: 'string' } },
    faq: {
      type: 'array',
      items: { type: 'object', required: ['q', 'a'], properties: { q: { type: 'string' }, a: { type: 'string' } } },
    },
    insufficient_material: { type: 'boolean' },
  },
} as const;

interface EvergreenOutput {
  title: string;
  standfirst: string;
  body_html: string;
  seo_title: string;
  seo_description: string;
  tags: string[];
  faq?: Array<{ q: string; a: string }>;
  insufficient_material?: boolean;
}

export async function writeEvergreenTopic(topicId: string): Promise<{ status: string; articleId?: string; reason?: string }> {
  const sb = createAdminClient();

  const { data: topic, error } = await sb
    .from('editorial_topics')
    .select('id, slug_key, title, game_key, content_type, intent, cluster, status')
    .eq('id', topicId)
    .single();

  if (error || !topic) return { status: 'skipped', reason: 'topic not found' };
  if (topic.status === 'published') return { status: 'skipped', reason: 'already written' };

  await sb.from('editorial_topics').update({ status: 'claimed' }).eq('id', topicId);

  // Everything the site already knows about this subject. An evergreen piece
  // is a synthesis of our own sourced reporting, not a fresh act of recall.
  const context = await gatherContext(topic.game_key as string | null, topic.title as string);

  if (context.articles.length === 0) {
    // Blocked, not open.
    //
    // "GTA 4 Story Explained" cannot be written, because this site has never
    // published anything about GTA IV and an evergreen page is synthesised
    // from our own reporting. Returning it to `open` looked harmless and was
    // not: the nightly pass takes the two highest-scoring open topics, this
    // one sorts high, and it would have consumed one of those two slots every
    // night forever while writing nothing. Half the evergreen throughput,
    // spent on a query that always bails.
    //
    // It also failed silently. Neither skip path logged anything, so a topic
    // that could never be written was indistinguishable from one that had not
    // come up yet.
    //
    // `analyzeGaps` reopens a blocked topic once the archive covers its
    // subject, which is the right trigger: the thing that changes is coverage,
    // not time.
    // The error is checked because the first version of this was not, and it
    // failed: 'blocked' was not in the status check constraint, so the UPDATE
    // was rejected, supabase-js returned the error instead of throwing it,
    // and the topic stayed `claimed` — worse than where it started, since
    // claimed rows are invisible to both the open query and the blocked one.
    // On a write whose only job is to record why something stopped, not
    // reading the result defeats the purpose.
    const { error: blockErr } = await sb.from('editorial_topics').update({
      status: 'blocked',
      notes: { blocked_reason: 'no coverage in the archive to build on', at: new Date().toISOString() },
      updated_at: new Date().toISOString(),
    }).eq('id', topicId);

    if (blockErr) {
      await logWarn('write', 'could not mark topic blocked', { topic: topic.title, error: blockErr.message }, topicId);
    } else {
      await logWarn('write', 'evergreen topic has nothing to build on', { topic: topic.title }, topicId);
    }
    return { status: 'blocked', reason: 'no existing coverage to build on' };
  }

  const target = lengthTarget(topic.content_type as string);
  const gameName = await gameNameFor(topic.game_key as string | null);

  // How long this page can honestly be, given what the archive actually holds
  // on the subject.
  //
  // The type floors assume a reporter with a story in hand. A reference page
  // is written from our own back catalogue, and some subjects have very
  // little in it: Rockstar has not published GTA VI's system requirements, so
  // the honest page about them is a few hundred words saying what is and is
  // not known. Holding it to an explainer's 700 leaves two outcomes, and both
  // are worse than a short correct page — a padded one, or none at all.
  //
  // A quarter of the source material is a deliberately conservative ratio.
  // Writing more words than the material supports is where padding starts.
  const materialWords = context.text.split(/\s+/).length;
  const floor = Math.max(400, Math.min(target.min, Math.round(materialWords / 4)));

  const { data: draft, meta } = await completeJSON<EvergreenOutput>({
    task: 'write',
    system: `You write reference articles for GTAViceNews about the Grand Theft
Auto series. These are pages people find by searching a question, so they must
answer that question directly and completely.

- Answer the question in the first two sentences. Do not build up to it.
- Everything factual must come from the REFERENCE MATERIAL below. It is our own
  published, sourced reporting. You have no independent knowledge of this
  subject and must not add anything the material does not support.
- Where the material is uncertain or reports something unconfirmed, say so
  plainly rather than resolving it.
- Structure with <h2> where the subject genuinely has parts.
- No filler, no "in conclusion", no restating the question back at the reader.
- Never invent dates, prices, statistics or quotes.

LENGTH IS A REQUIREMENT, AND SO IS NOT PADDING
The floor you are given is a hard minimum: a draft below it is rejected
outright and nothing is published. Reach it by covering more of the subject,
never by saying the same thing at greater length.

Someone searching this question wants the surrounding detail too. Work through
the material and give each distinct part of the answer its own <h2> section --
what is established, what is still unconfirmed, what changed and when, how it
compares to the previous game, what it means for the reader in practice.

Every <h2> must be followed by at least two <p> paragraphs of prose. A page
that is headings and bullet lists with no prose between them is rejected: it
reads as notes rather than as writing, and it is the thing to avoid most when
you are asked for more sections. Lists are for genuinely enumerable things,
never as a substitute for explaining something.

If the reference material genuinely cannot support the floor, set
insufficient_material: true and stop. Those are the only two acceptable
outcomes. Do not submit a short draft: an honest "not enough material" is
useful, and a padded article is worse than no article, but a draft that stops
early because you ran out of momentum is neither.`,
    prompt: `Topic: ${topic.title}
Game: ${gameName}
Search intent this page must satisfy: ${topic.intent ?? topic.title}
Content type: ${topic.content_type}
Length: aim for ${Math.max(floor, Math.min(target.target, floor * 2))} words. Hard floor ${floor} words — below that it is rejected.

REFERENCE MATERIAL — our own published articles on this subject:
${context.text}

Return JSON only.`,
    schema: EVERGREEN_SCHEMA as unknown as Record<string, unknown>,
    maxTokens: 10_000,
    temperature: 0.6,
    promptVersion: 'evergreen-v3',
    refId: topicId,
  });

  if (draft.insufficient_material) {
    // Left open rather than blocked: the writer judged this particular
    // material thin, which a few more published articles on the subject can
    // change. Unlike the case above there IS material, so tomorrow's attempt
    // is not guaranteed to reach the same conclusion.
    await sb.from('editorial_topics').update({ status: 'open' }).eq('id', topicId);
    await logWarn('write', 'writer reported insufficient material for topic', {
      topic: topic.title, sources: context.articles.length,
    }, topicId);
    return { status: 'skipped', reason: 'model reported insufficient material' };
  }

  const qc = runQC({
    title: draft.title,
    standfirst: draft.standfirst,
    bodyHtml: draft.body_html,
    seoTitle: draft.seo_title,
    seoDescription: draft.seo_description,
    contentType: topic.content_type as string,
    confirmation: 'reported',
    minWords: floor,
    // An evergreen piece inherits the source chain of everything it
    // synthesises, so the sourcing requirement is satisfied by its inputs.
    sourceUrls: context.sourceUrls,
  });

  if (!qc.ok) {
    await sb.from('editorial_topics').update({ status: 'open' }).eq('id', topicId);
    await logWarn('write', 'evergreen rejected by QC', { errors: qc.errors, topic: topic.title }, topicId);
    return { status: 'held', reason: qc.errors.join('; ') };
  }

  const translationGroup = crypto.randomUUID();

  // Official game art first here, which is the opposite of the news path, and
  // deliberately so. A news photograph carries the caption of the event it was
  // taken for. Inheriting one put "Rockstar confirms GTA 6 won't have
  // microtransactions" under a page titled "GTA 6 vs GTA 5: What Has Actually
  // Changed" — a caption describing a different story entirely. An evergreen
  // page is not about one event, so it wants an image that is not either.
  //
  // A borrowed news image is still better than none, so it remains the
  // fallback, but its caption is replaced with something true of the picture
  // rather than of the article it came from.
  const art = officialArtFor((topic.game_key as string) ?? null, translationGroup);
  const borrowed = context.coverUrl && isRenderableImage(context.coverUrl)
    ? { url: context.coverUrl, alt: `${gameName} artwork`, credit: context.coverCredit }
    : null;
  const cover = art
    ? { url: art.url, alt: art.description, credit: art.credit as string | null }
    : borrowed;

  const articleId = await insertArticle(
    {
      locale: 'en',
      translationGroup,
      gameKey: (topic.game_key as string) ?? 'gta_series',
      contentType: topic.content_type as string,
      confirmation: 'reported',
      category: 'guides',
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
      provenance: {
        model: `${meta.provider}/${meta.model}`,
        prompt_version: 'evergreen-v3',
        topic_id: topicId,
        built_from: context.articles.map(a => a.id),
      },
      status: 'published',
      decayDueAt: decayHorizon(topic.content_type as string, draft.title),
    },
    context.sources,
  );

  await sb.from('editorial_topics').update({
    status: 'published', article_id: articleId, updated_at: new Date().toISOString(),
  }).eq('id', topicId);

  await enqueue('translate_article', { articleId }, { idempotencyKey: `translate:${articleId}`, priority: 45 });
  await enqueue('link_entities', { articleId }, { idempotencyKey: `entities:${articleId}`, priority: 25 });

  await logInfo('write', `published evergreen "${draft.title}"`, { words: qc.wordCount }, articleId);
  return { status: 'published', articleId };
}

async function gatherContext(gameKey: string | null, topicTitle: string) {
  const sb = createAdminClient();

  // Full-text search over our own archive for the topic's terms.
  const terms = topicTitle.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/)
    .filter(w => w.length > 3).slice(0, 6).join(' | ');

  let query = sb
    .from('articles')
    .select('id, title, standfirst, summary, body_html, published_at, cover_url, cover_alt, cover_credit')
    .eq('locale', 'en')
    .eq('status', 'published')
    .is('deleted_at', null)
    .limit(8);

  if (terms) query = query.textSearch('search_vector', terms, { config: 'simple' });
  if (gameKey) query = query.eq('game_key', gameKey);

  const { data } = await query;
  const articles = (data ?? []) as Array<{
    id: string; title: string; standfirst: string | null; summary: string;
    body_html: string; published_at: string;
    cover_url: string | null; cover_alt: string | null; cover_credit: string | null;
  }>;

  const text = articles
    .map(a => `--- OUR ARTICLE: ${a.title} (${a.published_at?.slice(0, 10)}) ---\n${a.body_html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 3000)}`)
    .join('\n\n');

  const { data: srcRows } = articles.length
    ? await sb.from('article_sources')
        .select('source_name, source_url, publisher, source_type')
        .in('article_id', articles.map(a => a.id))
        .limit(12)
    : { data: [] };

  const seen = new Set<string>();
  const sources = (srcRows ?? []).filter(r => {
    const u = r.source_url as string;
    if (seen.has(u)) return false;
    seen.add(u);
    return true;
  }).map(r => ({
    name: r.source_name as string,
    url: r.source_url as string,
    publisher: (r.publisher as string) ?? undefined,
    sourceType: (r.source_type as string) ?? undefined,
  }));

  // cover_url was missing from the select above, so this find could never
  // match and every evergreen page shipped with no image — invisible, because
  // the article itself looked fine.
  const withCover = articles.find(a => a.cover_url);

  return {
    articles,
    text,
    sources,
    sourceUrls: sources.map(s => s.url),
    coverUrl: withCover?.cover_url ?? null,
    coverAlt: withCover?.cover_alt ?? null,
    coverCredit: withCover?.cover_credit ?? null,
  };
}

async function gameNameFor(gameKey: string | null): Promise<string> {
  if (!gameKey) return 'Grand Theft Auto';
  const { data } = await createAdminClient().from('games').select('name').eq('key', gameKey).single();
  return (data?.name as string) ?? 'Grand Theft Auto';
}

// ─── Gap analysis ──────────────────────────────────────────────────────────

/**
 * Look at what the site has and score what it is missing.
 *
 * Answers "what does this site need?" rather than "what shall we write
 * today?" — the distinction the old pipeline never made, and the reason it
 * produced San Andreas retrospectives on a rotation while GTA VI questions
 * went unanswered.
 */
export async function analyzeGaps(): Promise<{ opened: number; rescored: number }> {
  const sb = createAdminClient();

  const { data: games } = await sb.from('games').select('key, name, priority').eq('hub_enabled', true);
  const { data: counts } = await sb
    .from('articles')
    .select('game_key')
    .eq('locale', 'en')
    .eq('status', 'published')
    .is('deleted_at', null);

  const coverage = new Map<string, number>();
  for (const row of counts ?? []) {
    const k = (row.game_key as string) ?? 'unknown';
    coverage.set(k, (coverage.get(k) ?? 0) + 1);
  }

  let rescored = 0;
  const { data: open } = await sb
    .from('editorial_topics')
    .select('id, game_key, score, content_type')
    .eq('status', 'open')
    .limit(200);

  for (const topic of open ?? []) {
    const game = (games ?? []).find(g => g.key === topic.game_key);
    const have = coverage.get((topic.game_key as string) ?? '') ?? 0;
    // Priority of the game, minus how well we already cover it. A game with
    // 60 articles needs the next one less than a game with three.
    const score = Math.max(
      5,
      Math.min(100, ((game?.priority as number) ?? 40) - Math.min(45, have * 1.5)),
    );
    if (Math.abs(score - Number(topic.score)) > 3) {
      await sb.from('editorial_topics').update({ score, updated_at: new Date().toISOString() }).eq('id', topic.id);
      rescored++;
    }
  }

  // Release topics stranded mid-write.
  //
  // writeEvergreenTopic marks a topic `claimed` before it starts. If the
  // process dies after that — a function timeout, a crash, or the constraint
  // violation that put one there while this was being built — the row is
  // invisible to every query: not open, not blocked, not published. It simply
  // stops existing as far as the newsroom is concerned. This is the same
  // reclaim reclaimStuckJobs does for the queue, applied to the one other
  // place that claims work.
  const staleClaim = new Date(Date.now() - 60 * 60_000).toISOString();
  const { data: stranded } = await sb
    .from('editorial_topics')
    .update({ status: 'open', updated_at: new Date().toISOString() })
    .eq('status', 'claimed')
    .lt('updated_at', staleClaim)
    .select('id, title');

  for (const t of stranded ?? []) {
    await logWarn('gaps', `released "${t.title}" from a claim that never finished`, {}, t.id as string);
  }

  // Reopen anything that was blocked for want of material, once the archive
  // has some.
  //
  // A topic is blocked when nothing in our own reporting covers its subject —
  // "GTA 4 Story Explained" against an archive with no GTA IV in it. What
  // changes that is coverage, not time, so this is the right place to notice:
  // the coverage map is already built two lines up. Without it a blocked
  // topic would stay blocked after the gap closed, which is the same silent
  // dead end in a different costume.
  let reopened = 0;
  const { data: blocked } = await sb
    .from('editorial_topics')
    .select('id, game_key, title')
    .eq('status', 'blocked')
    .limit(100);

  for (const topic of blocked ?? []) {
    // Three articles is enough to synthesise from; one is not.
    if ((coverage.get((topic.game_key as string) ?? '') ?? 0) < 3) continue;
    await sb.from('editorial_topics').update({
      status: 'open',
      notes: {},
      updated_at: new Date().toISOString(),
    }).eq('id', topic.id);
    reopened++;
    await logInfo('gaps', `reopened "${topic.title}" — the archive now covers it`, {}, topic.id as string);
  }

  await logInfo('gaps', 'gap analysis complete', {
    rescored, reopened, released: (stranded ?? []).length, coverage: Object.fromEntries(coverage),
  });
  return { opened: reopened, rescored };
}

/** Queue the highest-value backlog items for writing. */
export async function queueEvergreenWork(limit = 2): Promise<number> {
  const sb = createAdminClient();
  const { data } = await sb
    .from('editorial_topics')
    .select('id, title, score')
    .eq('status', 'open')
    .order('score', { ascending: false })
    .limit(limit);

  let queued = 0;
  for (const topic of data ?? []) {
    const id = await enqueue('evergreen_topic', { topicId: topic.id }, {
      idempotencyKey: evergreenKey(topic.id as string),
      priority: 20,
      maxAttempts: 2,
    });
    if (id) queued++;
  }
  return queued;
}

/**
 * One attempt per topic per day.
 *
 * A topic whose draft is rejected by QC goes back to `open`, but the job that
 * produced it completes — it did its work and reported a hold. With a key of
 * just `evergreen:<id>` that completed row then blocks the topic from ever
 * being queued again: enqueue refuses the duplicate, the topic sits open
 * forever, and the daily pass walks past it every night without noticing.
 *
 * Fourteen of the twenty seeded launch topics were in exactly that state, and
 * the only reason they were written is that the job rows were deleted by hand
 * three times. Nothing in the system would have recovered them.
 *
 * Dating the key gives the topic a fresh attempt each day, which matches the
 * cadence of the pass that queues it, while still refusing to queue the same
 * topic twice in one run. A prompt fix or a model coming back into quota is
 * picked up on its own, the next night.
 */
function evergreenKey(topicId: string): string {
  return `evergreen:${topicId}:${new Date().toISOString().slice(0, 10)}`;
}
