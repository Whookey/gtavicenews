/**
 * Persistence for articles — inserts, updates, revisions and slug allocation.
 *
 * Kept separate from write.ts so that "how we decide what to say" and "how it
 * reaches the database" can change independently, and so the refresh path can
 * reuse exactly the same write semantics as the original publication.
 */

import { createAdminClient } from '../supabase/admin';
import { slugify, countWords } from './qc';
import { logInfo, logWarn } from './log';

type Admin = ReturnType<typeof createAdminClient>;

export interface ArticleDraft {
  locale: string;
  translationGroup: string;
  storyId?: string | null;
  gameKey: string;
  contentType: string;
  confirmation: string;
  category: string;
  title: string;
  standfirst: string;
  summary: string;
  bodyHtml: string;
  seoTitle?: string;
  seoDescription?: string;
  tags: string[];
  faq?: Array<{ q: string; a: string }> | null;
  coverUrl?: string | null;
  coverAlt?: string | null;
  coverCredit?: string | null;
  provenance: Record<string, unknown>;
  /** Null publishes immediately; a status of 'draft' holds it for review. */
  status?: 'published' | 'draft';
  /** When the facts in this piece should next be re-examined (#18). */
  decayDueAt?: string | null;
}

export interface SourceRecord {
  name: string;
  url: string;
  publisher?: string;
  sourceType?: string;
  reliability?: number;
  claim?: string;
  publishedAt?: string | null;
  retrievedAt?: string;
}

/**
 * Reserve a slug that is unique within the locale.
 *
 * Collisions are rare but real — two different stories can produce the same
 * headline words. The unique index on (locale, slug) is the authority; this
 * just finds the next free suffix so an insert never fails on it.
 */
export async function allocateSlug(sb: Admin, locale: string, title: string, excludeId?: string): Promise<string> {
  const base = slugify(title);

  const { data } = await sb
    .from('articles')
    .select('id, slug')
    .eq('locale', locale)
    .or(`slug.eq.${base},slug.like.${base}-%`);

  const taken = new Set(
    (data ?? []).filter(r => r.id !== excludeId).map(r => r.slug as string),
  );
  if (!taken.has(base)) return base;

  for (let n = 2; n < 50; n++) {
    const candidate = `${base}-${n}`;
    if (!taken.has(candidate)) return candidate;
  }
  // Fifty collisions on one headline means something upstream is looping;
  // a timestamped slug is a worse URL but better than an infinite retry.
  return `${base}-${Date.now().toString(36)}`;
}

export async function insertArticle(draft: ArticleDraft, sources: SourceRecord[]): Promise<string> {
  const sb = createAdminClient();
  const slug = await allocateSlug(sb, draft.locale, draft.title);
  const now = new Date().toISOString();
  const status = draft.status ?? 'published';

  const { data, error } = await sb
    .from('articles')
    .insert({
      translation_group: draft.translationGroup,
      story_id: draft.storyId ?? null,
      locale: draft.locale,
      slug,
      title: draft.title,
      standfirst: draft.standfirst,
      summary: draft.summary,
      body_html: draft.bodyHtml,
      seo_title: draft.seoTitle ?? null,
      seo_description: draft.seoDescription ?? null,
      cover_url: draft.coverUrl ?? null,
      cover_alt: draft.coverAlt ?? null,
      cover_credit: draft.coverCredit ?? null,
      category: draft.category,
      content_type: draft.contentType,
      confirmation: draft.confirmation,
      tags: draft.tags,
      game_key: draft.gameKey,
      faq: draft.faq && draft.faq.length > 0 ? draft.faq : null,
      status,
      review_status: status === 'published' ? 'published' : 'pending',
      published_at: status === 'published' ? now : null,
      word_count: countWords(draft.bodyHtml),
      revision: 1,
      is_ai_generated: true,
      author_name: 'GTAViceNews Newsroom',
      provenance: draft.provenance,
      last_verified_at: now,
      decay_due_at: draft.decayDueAt ?? null,
      // trust_label is the legacy column the old frontend reads; keep it in
      // step with confirmation so nothing regresses during the cutover.
      trust_label: legacyTrustLabel(draft.confirmation),
    })
    .select('id')
    .single();

  if (error) throw new Error(`article insert failed (${draft.locale}): ${error.message}`);
  const articleId = data.id as string;

  if (sources.length > 0) {
    await attachSources(sb, articleId, sources);
  }

  await sb.from('article_revisions').insert({
    article_id: articleId,
    revision: 1,
    title: draft.title,
    summary: draft.summary,
    body_html: draft.bodyHtml,
    change_note: 'initial publication',
    provenance: draft.provenance,
  });

  return articleId;
}

async function attachSources(sb: Admin, articleId: string, sources: SourceRecord[]): Promise<void> {
  const { error } = await sb.from('article_sources').insert(
    sources.map((s, i) => ({
      article_id: articleId,
      source_name: s.name.slice(0, 200),
      source_url: s.url,
      publisher: s.publisher ?? null,
      source_type: s.sourceType ?? null,
      reliability: s.reliability ?? null,
      claim: s.claim ?? null,
      source_date: s.publishedAt ? s.publishedAt.slice(0, 10) : null,
      retrieved_at: s.retrievedAt ?? new Date().toISOString(),
      sort_order: i,
    })),
  );
  if (error) await logWarn('publish', 'source attach failed', { articleId, error: error.message });
}

/**
 * Update an existing article in place, keeping its URL and its history.
 *
 * This is the capability the old system lacked entirely (#164). When Rockstar
 * confirms something we previously reported, the right response is to update
 * the piece that already ranks — not to publish a second one competing with
 * it for the same query.
 */
export async function reviseArticle(opts: {
  articleId: string;
  title?: string;
  standfirst?: string;
  summary?: string;
  bodyHtml: string;
  confirmation?: string;
  changeNote: string;
  provenance: Record<string, unknown>;
  addSources?: SourceRecord[];
  decayDueAt?: string | null;
}): Promise<number> {
  const sb = createAdminClient();

  const { data: current, error: readErr } = await sb
    .from('articles')
    .select('id, revision, title, summary, body_html, slug, locale')
    .eq('id', opts.articleId)
    .single();

  if (readErr || !current) throw new Error(`cannot load article ${opts.articleId}: ${readErr?.message}`);

  const nextRevision = (current.revision as number) + 1;

  // Snapshot the outgoing version first. If anything below fails the previous
  // text is already recoverable, which is the whole point of revisions (#43).
  await sb.from('article_revisions').insert({
    article_id: opts.articleId,
    revision: current.revision,
    title: current.title,
    summary: current.summary,
    body_html: current.body_html,
    change_note: 'superseded',
    provenance: {},
  });

  const now = new Date().toISOString();
  const patch: Record<string, unknown> = {
    body_html: opts.bodyHtml,
    word_count: countWords(opts.bodyHtml),
    revision: nextRevision,
    updated_at: now,
    last_verified_at: now,
    provenance: opts.provenance,
  };
  // The slug deliberately does not change on revision. A URL that moves loses
  // its ranking, and an update is the same story, not a new one.
  if (opts.title) patch.title = opts.title;
  if (opts.standfirst) patch.standfirst = opts.standfirst;
  if (opts.summary) patch.summary = opts.summary;
  if (opts.confirmation) {
    patch.confirmation = opts.confirmation;
    patch.trust_label = legacyTrustLabel(opts.confirmation);
  }
  if (opts.decayDueAt !== undefined) patch.decay_due_at = opts.decayDueAt;

  const { error } = await sb.from('articles').update(patch).eq('id', opts.articleId);
  if (error) throw new Error(`article revision failed: ${error.message}`);

  await sb.from('article_revisions').insert({
    article_id: opts.articleId,
    revision: nextRevision,
    title: opts.title ?? current.title,
    summary: opts.summary ?? current.summary,
    body_html: opts.bodyHtml,
    change_note: opts.changeNote,
    provenance: opts.provenance,
  });

  if (opts.addSources?.length) await attachSources(sb, opts.articleId, opts.addSources);

  await logInfo('publish', `revised article to r${nextRevision}`, { note: opts.changeNote }, opts.articleId);
  return nextRevision;
}

/** Roll an article back to a stored revision. */
export async function rollbackArticle(articleId: string, toRevision: number): Promise<void> {
  const sb = createAdminClient();
  const { data: rev, error } = await sb
    .from('article_revisions')
    .select('title, summary, body_html')
    .eq('article_id', articleId)
    .eq('revision', toRevision)
    .single();

  if (error || !rev) throw new Error(`revision ${toRevision} not found for ${articleId}`);

  await reviseArticle({
    articleId,
    title: rev.title as string,
    summary: rev.summary as string,
    bodyHtml: rev.body_html as string,
    changeNote: `rolled back to revision ${toRevision}`,
    provenance: { rollback_from: toRevision },
  });
}

/** Soft delete — recoverable, and invisible to every public query (#114). */
export async function softDeleteArticle(articleId: string, reason: string): Promise<void> {
  const sb = createAdminClient();
  await sb.from('articles').update({
    deleted_at: new Date().toISOString(),
    status: 'archived',
    provenance: { deleted_reason: reason },
  }).eq('id', articleId);
  await logInfo('publish', 'article soft-deleted', { reason }, articleId);
}

/**
 * The legacy `trust_label` column, derived rather than duplicated.
 *
 * V2 reasons in terms of `confirmation`; this keeps the old column truthful
 * for anything still reading it until the cutover is complete.
 */
function legacyTrustLabel(confirmation: string): string {
  switch (confirmation) {
    case 'confirmed':   return 'official';
    case 'reported':    return 'trusted_source';
    case 'unconfirmed': return 'rumor';
    default:            return 'speculation';
  }
}

/**
 * How long until a piece's facts should be re-examined.
 *
 * News about a moving target (a release date, a price, a platform list) goes
 * stale fast and is exactly the content that damages trust when it rots.
 * Evergreen guides age slowly. Returning null means "no scheduled recheck".
 */
export function decayHorizon(contentType: string, text: string): string | null {
  const volatile = /\b(release date|launch date|price|pre-?order|system requirements|delay|platform|coming to|out on)\b/i;
  const days =
    volatile.test(text) ? 14 :
    contentType === 'news' || contentType === 'breaking' ? 45 :
    contentType === 'update' ? 30 :
    contentType === 'guide' || contentType === 'how_to' ? 180 :
    120;
  return new Date(Date.now() + days * 86_400_000).toISOString();
}
