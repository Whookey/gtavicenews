import { createAdminClient } from '../supabase/admin';
import { findCoverImageCandidates, fetchSourceOgImages, getRandomPoolImage } from '../image-finder';
import { scoreImageCandidate, type ImageCandidate, type ScoredImage } from './image-relevance';
import { generateAICoverImage } from './ai-cover';
import { createAutoDiscussionThread, createAutoPoll } from './auto-discussion';
import { postArticleToX } from '../social/x-post';
import type { PipelineArticle, PipelineOutput } from './schema';
import type { GameKey } from './game-config';
import type { Locale } from '../../types';

function safeHostname(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return 'unknown';
  }
}

export interface PublishResult {
  autoPublished: number;
  sentToReview: number;
  duplicatesSkipped: number;
  runId: string;
}

// ─── Duplicate detection ────────────────────────────────────────────────────

const TITLE_STOPWORDS = new Set([
  'the', 'a', 'an', 'of', 'in', 'on', 'for', 'to', 'and', 'is', 'are', 'with',
  'gta', 'vi', '6', 'grand', 'theft', 'auto', 'news', 'update', 'latest', '2025', '2026',
]);

function titleWords(title: string): Set<string> {
  return new Set(
    title
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s]/gu, ' ')
      .split(/\s+/)
      .filter(w => w.length > 2 && !TITLE_STOPWORDS.has(w)),
  );
}

/** Jaccard similarity of meaningful title words. */
export function titleSimilarity(a: string, b: string): number {
  const wa = titleWords(a);
  const wb = titleWords(b);
  if (wa.size === 0 || wb.size === 0) return 0;
  let intersect = 0;
  for (const w of wa) if (wb.has(w)) intersect++;
  return intersect / (wa.size + wb.size - intersect);
}

const DUPLICATE_THRESHOLD = 0.6;
const BODY_DUPLICATE_THRESHOLD = 0.4;

// Score a free cover candidate has to reach before it is published as-is.
// Below this the story gets a generated image instead, so the cost lands
// only where the collected candidates are genuinely poor.
const COVER_SCORE_TARGET = 85;

/** Recent titles (all locales) — used for both prompt-level and publish-level dedup. */
export async function getRecentTitles(gameKey: GameKey, days = 45): Promise<{ title: string; locale: string }[]> {
  const sb = createAdminClient();
  const since = new Date(Date.now() - days * 86_400_000).toISOString();
  const [a, g] = await Promise.all([
    sb.from('articles').select('title, locale').eq('game_key', gameKey).gte('created_at', since)
      .order('created_at', { ascending: false }).limit(160),
    sb.from('guides').select('title, locale').eq('game_key', gameKey).gte('created_at', since)
      .order('created_at', { ascending: false }).limit(80),
  ]);
  return [...(a.data ?? []), ...(g.data ?? [])] as { title: string; locale: string }[];
}

interface RecentBodyRow { locale: string; body_html: string; content_hash: string | null }

/** Recent body text + hashes — separate from getRecentTitles() so run-game.ts's
 * prompt-level dedup (which only needs titles) doesn't pay for body_html payloads. */
async function getRecentBodiesForDedup(sb: ReturnType<typeof createAdminClient>, gameKey: GameKey, days = 45): Promise<RecentBodyRow[]> {
  const since = new Date(Date.now() - days * 86_400_000).toISOString();
  const [a, g] = await Promise.all([
    sb.from('articles').select('locale, body_html, content_hash').eq('game_key', gameKey).gte('created_at', since)
      .order('created_at', { ascending: false }).limit(160),
    sb.from('guides').select('locale, body_html, content_hash').eq('game_key', gameKey).gte('created_at', since)
      .order('created_at', { ascending: false }).limit(80),
  ]);
  return [...(a.data ?? []), ...(g.data ?? [])] as RecentBodyRow[];
}

async function hashText(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('');
}

export function normalizeBodyForHash(html: string): string {
  return html.replace(/<[^>]+>/g, ' ').toLowerCase().replace(/\s+/g, ' ').trim();
}

// ─── Cover image reachability ───────────────────────────────────────────────

async function isImageReachable(url: string): Promise<boolean> {
  try {
    const res = await fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(5000) });
    if (!res.ok) return false;
    const type = res.headers.get('content-type') ?? '';
    return type.startsWith('image/') || type === '';
  } catch {
    return false;
  }
}

/**
 * Below this, an article goes to the review queue instead of straight live.
 *
 * The prompt asks for 900-1300 words, but a prompt is a request, not a
 * guarantee — the model under-delivers on thin source material, and 68
 * published articles averaging ~480 words is what got the site flagged for
 * "low value content". This is the enforcement half: short pieces still get
 * written and stored, they just don't publish themselves.
 */
const MIN_AUTOPUBLISH_WORDS = 700;

function wordCount(html: string): number {
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean).length;
}

function shouldAutoPublish(
  article: PipelineArticle,
  minConfidence: number,
  minSourceQuality: string,
): boolean {
  if (article.trust_label === 'rumor' || article.trust_label === 'speculation') return false;
  if (article.confidence_score < minConfidence) return false;
  if (wordCount(article.body_html) < MIN_AUTOPUBLISH_WORDS) return false;
  const qualityOrder = { high: 3, medium: 2, low: 1 };
  const articleQ  = qualityOrder[article.source_quality] ?? 0;
  const requiredQ = qualityOrder[minSourceQuality as 'high' | 'medium' | 'low'] ?? 3;
  if (articleQ < requiredQ) return false;
  return true;
}

/**
 * Group locale variants of the same story into translation groups.
 * A new group starts whenever a locale repeats — this handles any number of
 * locales per story (4 with EN, 3 for legacy outputs) without hardcoding.
 */
function groupByTopic(articles: PipelineArticle[]): Map<string, PipelineArticle[]> {
  const groups = new Map<string, PipelineArticle[]>();
  let current: PipelineArticle[] = [];
  let seen = new Set<string>();
  let groupIndex = 0;

  for (const article of articles) {
    if (seen.has(article.locale)) {
      groups.set(`group_${groupIndex++}`, current);
      current = [];
      seen = new Set<string>();
    }
    current.push(article);
    seen.add(article.locale);
  }
  if (current.length > 0) groups.set(`group_${groupIndex}`, current);
  return groups;
}

export async function publishPipelineResults(
  runId: string,
  outputs: PipelineOutput[],
  minConfidence: number,
  minSourceQuality: string,
  gameKey: GameKey = 'gta6',
): Promise<PublishResult> {
  const sb = createAdminClient();
  let autoPublished = 0;
  let sentToReview  = 0;
  let duplicatesSkipped = 0;

  // Fetched once per publish call: recent titles/bodies for dedup, recent
  // covers/hashes so the same image doesn't appear on many consecutive articles.
  const recentTitles = await getRecentTitles(gameKey);
  const recentBodies = await getRecentBodiesForDedup(sb, gameKey);
  const { data: recentCoverRows } = await sb
    .from('articles')
    .select('cover_url')
    .eq('game_key', gameKey)
    .order('created_at', { ascending: false })
    .limit(24);
  const recentCovers = (recentCoverRows ?? []).map(r => r.cover_url as string).filter(Boolean);

  const { data: recentImageRows } = await sb
    .from('content_images')
    .select('content_hash')
    .eq('status', 'selected')
    .not('content_hash', 'is', null)
    .order('created_at', { ascending: false })
    .limit(50);
  const recentImageHashes = new Set((recentImageRows ?? []).map(r => r.content_hash as string));

  for (const output of outputs) {
    const groups = groupByTopic(output.articles);

    for (const [, articleGroup] of groups) {
      // ── Duplicate gate: if any variant is too similar to a recent article
      // in the same locale — by title, body content, or exact body hash —
      // the whole story is a rehash — skip the group.
      let dup: PipelineArticle | undefined;
      let dupReason = '';
      for (const article of articleGroup) {
        const normalizedBody = normalizeBodyForHash(article.body_html);
        const bodyHash = await hashText(normalizedBody);

        const titleHit = recentTitles.find(r =>
          r.locale === article.locale && titleSimilarity(r.title, article.title) >= DUPLICATE_THRESHOLD,
        );
        if (titleHit) { dup = article; dupReason = `title similarity to "${titleHit.title}"`; break; }

        const bodyRows = recentBodies.filter(r => r.locale === article.locale);
        const hashHit = bodyRows.find(r => r.content_hash === bodyHash);
        if (hashHit) { dup = article; dupReason = 'exact body hash match'; break; }

        const bodyHit = bodyRows.find(r =>
          titleSimilarity(normalizeBodyForHash(r.body_html), normalizedBody) >= BODY_DUPLICATE_THRESHOLD,
        );
        if (bodyHit) { dup = article; dupReason = 'body content similarity'; break; }
      }
      if (dup) {
        console.warn(`[Publisher] Skipping duplicate story: "${dup.title}" (${dup.locale}) — ${dupReason}`);
        duplicatesSkipped += articleGroup.length;
        continue;
      }

      // ── Cover image: resolved once per story so all locales share it.
      //
      // Free candidates first; generation only when they fall short.
      //
      // The collect-and-score pipeline (pipeline suggestion + source og:image
      // + Wikipedia + curated stock pool) costs nothing but network calls, and
      // when it returns something that clears COVER_SCORE_TARGET a generated
      // cover is a paid upgrade nobody would notice. Generation now runs only
      // when scoring cannot clear that bar — the same threshold this code
      // already warned about — so the spend follows the stories that genuinely
      // have no usable image.
      //
      // Ordered the other way round it generated one image per story every
      // single day, whether or not a perfectly good editorial photo was one
      // fetch away. That was the largest line on the hosting bill.
      const lead = articleGroup[0];
      const bodyText = lead.body_html.replace(/<[^>]+>/g, ' ').slice(0, 800);

      let coverUrl: string;
      let coverAlt: string | undefined;
      let winner: ScoredImage | undefined;
      let coverSource: 'ai_generated' | 'scored' | 'pool_fallback';
      const scored: ScoredImage[] = [];

      const candidates: ImageCandidate[] = [];
      if (lead.cover_image_url && !recentCovers.includes(lead.cover_image_url) && (await isImageReachable(lead.cover_image_url))) {
        candidates.push({
          url: lead.cover_image_url,
          title: lead.cover_alt || lead.title,
          sourceType: 'pipeline_suggested',
          sourceDomain: safeHostname(lead.cover_image_url),
        });
      }
      // Real editorial images cited by the story itself (e.g. Rockstar Newswire's
      // own og:image) — tried before Wikipedia guesses/stock pool since they're
      // the actual image the article is about, not just topically adjacent.
      // Bare homepage citations ("https://www.ign.com") carry no specific
      // article to pull an og:image from — skip them rather than fetching
      // the site's generic logo/banner as a "cover image".
      const sourceUrls = lead.sources
        .map(s => s.source_url)
        .filter(Boolean)
        .filter(u => { try { return new URL(u).pathname.replace(/\/$/, '').length > 1; } catch { return false; } });
      const ogFound = await fetchSourceOgImages(sourceUrls);
      for (const og of ogFound) {
        if (!recentCovers.includes(og.url)) {
          candidates.push({ url: og.url, title: og.alt || lead.title, sourceType: og.sourceType, sourceDomain: og.sourceDomain });
        }
      }

      const found = await findCoverImageCandidates(lead.title, lead.category, lead.tags, bodyText, recentCovers);
      for (const f of found) {
        candidates.push({ url: f.url, title: f.alt || lead.title, sourceType: f.sourceType, sourceDomain: f.sourceDomain });
      }

      for (const c of candidates) {
        try {
          scored.push(await scoreImageCandidate(c, bodyText, lead.tags, recentImageHashes));
        } catch (err) {
          console.warn(`[Publisher] Image scoring failed for ${c.url}:`, err instanceof Error ? err.message : err);
        }
      }
      scored.sort((a, b) => b.score - a.score);
      winner = scored[0];

      if (winner && winner.score >= COVER_SCORE_TARGET) {
        coverUrl = winner.url;
        coverAlt = winner.title;
        coverSource = 'scored';
      } else {
        // Nothing free cleared the bar — this is the case generation exists for.
        const aiCover = await generateAICoverImage({
          title: lead.title,
          summary: lead.summary,
          category: lead.category,
          gameKey,
        });

        if (aiCover) {
          coverUrl = aiCover.url;
          coverAlt = aiCover.alt;
          coverSource = 'ai_generated';
          // The runner-up was not published, so its hash must not be recorded
          // as seen — otherwise a usable photo is burned without being used.
          winner = undefined;
        } else if (winner) {
          coverUrl = winner.url;
          coverAlt = winner.title;
          coverSource = 'scored';
          console.warn(`[Publisher] Best cover image scored ${winner.score}/100 (below ${COVER_SCORE_TARGET} target) and generation was unavailable for "${lead.title}" — publishing anyway rather than blocking.`);
        } else {
          // Every candidate failed to score (network issues) — last-resort pool fallback.
          const poolFallback = await findCoverImageCandidates(lead.title, lead.category, lead.tags, bodyText, recentCovers);
          coverUrl = poolFallback[poolFallback.length - 1]?.url ?? getRandomPoolImage(lead.category);
          coverAlt = `${gameKey.toUpperCase()} ${lead.category}`;
          coverSource = 'pool_fallback';
        }
      }
      recentCovers.push(coverUrl);
      if (winner) recentImageHashes.add(winner.contentHash);

      const translationGroupId = crypto.randomUUID();
      let imagesAudited = false;
      let leadArticleId: string | null = null;
      let leadTrustLabel = '';
      const titleByLocale: Record<string, string> = {};
      const slugByLocale: Record<string, string> = {};

      for (const article of articleGroup) {
        const autoPublish = shouldAutoPublish(article, minConfidence, minSourceQuality);
        const table = article.is_guide ? 'guides' : 'articles';
        const contentHash = await hashText(normalizeBodyForHash(article.body_html));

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
          cover_url: coverUrl,
          cover_alt: coverAlt ?? `${gameKey.toUpperCase()} ${article.category}`,
          category: article.is_guide ? (article.category || 'other') : article.category,
          tags: article.tags,
          game_key: gameKey,
          status: 'published',
          published_at: new Date().toISOString(),
          pipeline_run_id: runId,
          confidence_score: article.confidence_score,
          source_quality: article.source_quality,
          review_status: autoPublish ? 'published' : 'pending',
          is_ai_generated: true,
          author_name: 'GTAViceNews AI',
          content_hash: contentHash,
        };

        const articleRow = article.is_guide
          ? ({ ...baseRow, game_tag: article.game_tag ?? 'other', difficulty: article.difficulty ?? 'beginner' } as Record<string, unknown>)
          : ({ ...baseRow, trust_label: article.trust_label } as Record<string, unknown>);

        const { data: inserted, error } = await sb
          .from(table)
          .insert(articleRow)
          .select('id')
          .single();

        if (error) {
          console.error(`[Publisher] Failed to insert ${table} for ${article.locale}:`, error.message);
          continue;
        }

        if (inserted && article.sources.length > 0 && !article.is_guide) {
          await sb.from('article_sources').insert(
            article.sources.map((src, idx) => ({
              article_id: inserted.id,
              source_name: src.source_name,
              source_url:  src.source_url,
              source_date: src.source_date ?? null,
              sort_order:  idx,
            }))
          );
        }

        // Image audit trail: attach every scored candidate to the first
        // successfully-inserted row of the group — all locale variants
        // share the same cover image, so one set of audit rows is enough.
        if (!imagesAudited && inserted && !article.is_guide) {
          imagesAudited = true;
          if (coverSource === 'ai_generated') {
            await sb.from('content_images').insert({
              article_id: inserted.id,
              url: coverUrl,
              alt_text: coverAlt,
              source: 'ai_generated',
              source_type: 'ai_generated',
              keywords: article.tags,
              description: coverAlt,
              relevance_score: 100,
              status: 'selected',
            });
          } else if (scored.length > 0) {
            await sb.from('content_images').insert(
              scored.map(s => ({
                article_id: inserted.id,
                url: s.url,
                alt_text: s.title,
                source: s.sourceType,
                source_type: s.sourceType,
                keywords: article.tags,
                description: s.title,
                content_hash: s.contentHash || null,
                relevance_score: s.score,
                status: s.url === coverUrl ? 'selected' : 'rejected',
              })),
            );
          }
        }

        if (autoPublish) autoPublished++;
        else sentToReview++;

        // New titles join the dedup set so later stories in the same run
        // can't duplicate them either.
        recentTitles.push({ title: article.title, locale: article.locale });
        recentBodies.push({ locale: article.locale, body_html: article.body_html, content_hash: contentHash });

        // Community automation: one discussion thread per locale (matches
        // the site's per-locale content architecture); track the lead
        // (first non-guide) article for the once-per-story poll below.
        if (inserted && autoPublish && !article.is_guide) {
          await createAutoDiscussionThread(sb, {
            id: inserted.id,
            locale: article.locale,
            title: article.title,
            summary: article.summary,
            category: article.category,
          });
          titleByLocale[article.locale] = article.title;
          slugByLocale[article.locale] = slug;
          if (!leadArticleId) {
            leadArticleId = inserted.id;
            leadTrustLabel = article.trust_label ?? '';
          }
        }
      }

      // One poll per story (not per locale — polls hold all 4 locale
      // variants in a single row), only for debate-worthy rumor/speculation.
      if (leadArticleId) {
        await createAutoPoll(sb, { id: leadArticleId, trustLabel: leadTrustLabel, titleByLocale });

        // One tweet per published story, not per locale — prefer English
        // for the widest audience, fall back to whichever locale published.
        // Curated stock-pool images are hand-verified safe (see image-finder.ts);
        // a Wikipedia/source-article pick that scored very low is more likely a
        // wrong match (e.g. wrong Wikipedia term) than a generic-but-fine photo,
        // so only those need a score floor before going out publicly.
        const coverSafeForSocial = coverSource === 'ai_generated' || coverSource === 'pool_fallback'
          || (!!winner && (winner.sourceType === 'stock_pool' || winner.score >= 20));
        const tweetLocale = (titleByLocale.en ? 'en' : Object.keys(titleByLocale)[0]) as Locale | undefined;
        if (tweetLocale && coverSafeForSocial) {
          await postArticleToX({
            title: titleByLocale[tweetLocale],
            gameKey,
            locale: tweetLocale,
            slug: slugByLocale[tweetLocale],
          });
        }
      }
    }
  }

  return { autoPublished, sentToReview, duplicatesSkipped, runId };
}

export async function getPipelineConfig() {
  const sb = createAdminClient();
  const { data } = await sb.from('pipeline_config').select('*').single();
  return data ?? {
    is_active: true,
    daily_limit: 20,
    auto_publish_min_confidence: 0.82,
    auto_publish_source_quality: 'high',
    news_topics:  ['GTA 6 news 2026'],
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
