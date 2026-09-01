/**
 * Signal clustering — turning "17 feeds mentioned a thing" into one story.
 *
 * This is the module that decides how many articles the site publishes, and
 * it is the one the old pipeline had no equivalent of. In a single sweep the
 * monitor picked up "GTA 6 Already Has Way More Vehicles Than GTA 5" from
 * Kotaku and from three separate Google News queries. Four rows, one event.
 * Writing four articles about it is how a site becomes a content farm; the
 * correct output is one story with four sources behind it (#42).
 *
 * Clustering is done with string similarity rather than embeddings on
 * purpose. Headlines about the same event share proper nouns ("Lucia",
 * "Vice City", "sprint"), which is exactly what token overlap catches, and it
 * costs nothing — where an embedding pass over 250 signals a sweep is a real
 * bill for a judgement string overlap already makes correctly. The model is
 * spent on writing, not on noticing that two headlines are the same headline.
 */

import { createAdminClient } from '../supabase/admin';
import { logInfo, logWarn } from './log';
import { subjectFocus } from './monitor';

// ─── Title normalisation ───────────────────────────────────────────────────

/**
 * Words carrying no distinguishing power in GTA headlines. "GTA" and "6"
 * appear in nearly every signal we hold, so leaving them in makes every pair
 * of unrelated stories look 30% similar.
 */
const STOPWORDS = new Set([
  'the','a','an','of','in','on','for','to','and','is','are','was','were','with','at','by','from',
  'this','that','it','its','as','be','has','have','had','but','not','you','your','we','our','how',
  'what','why','when','who','all','new','more','most','just','now','out','about','after','before',
  'gta','vi','6','v','5','grand','theft','auto','rockstar','games','game','news','update','latest',
  'says','say','said','get','gets','got','one','can','will','than','then','also','into','over',
  '2025','2026','2027',
]);

export function tokenize(title: string): Set<string> {
  return new Set(
    title
      .toLowerCase()
      .replace(/[‘’“”]/g, "'")
      .replace(/[^\p{L}\p{N}\s]/gu, ' ')
      .split(/\s+/)
      .filter(w => w.length > 2 && !STOPWORDS.has(w)),
  );
}

/**
 * How alike two headlines are.
 *
 * Not plain Jaccard, because Jaccard punishes exactly the case that matters
 * most. Two outlets covering one event rewrite the headline at different
 * lengths — "GTA 6 Removes The Series' Worst Feature" against "GTA 6 Removes
 * Its Most Hated Sprint Mechanic" — and the extra words in the longer version
 * inflate the union and drag the score down to 0.29 for a pair any editor
 * would call the same story. Those two really did become two separate rows in
 * the live pool.
 *
 * Containment (shared / smaller set) measures the thing we actually care
 * about: is the shorter headline essentially a subset of the longer one. It
 * is used alongside Jaccard, best-of-two.
 *
 * The floor of two shared words is what keeps containment honest. Without it a
 * two-token headline sharing one token scores 0.5 and merges with anything.
 */
export function similarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;

  let shared = 0;
  for (const w of a) if (b.has(w)) shared++;

  // One word in common is a coincidence, not a story.
  if (shared < 2) return 0;

  const union = a.size + b.size - shared;
  return Math.max(shared / union, shared / Math.min(a.size, b.size));
}

/** Plain Jaccard, kept for callers that want the raw overlap. */
export function jaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let shared = 0;
  for (const w of a) if (b.has(w)) shared++;
  return shared / (a.size + b.size - shared);
}

/**
 * Two headlines describe the same event at or above this.
 *
 * Set it higher and the site publishes one event twice; lower and distinct
 * stories get silently merged, which is the worse failure — a merged story is
 * never told at all.
 */
const SAME_EVENT = 0.34;

/** How far back an existing story can absorb a new signal. */
const STORY_WINDOW_HOURS = 96;

// ─── Types ─────────────────────────────────────────────────────────────────

interface SignalRow {
  id: string;
  source_key: string;
  title: string;
  summary: string | null;
  url: string;
  game_key: string | null;
  relevance: number;
  published_at: string | null;
  raw: { tier?: string; reliability?: number };
}

interface StoryRow {
  id: string;
  headline: string;
  game_key: string | null;
  status: string;
  signal_count: number;
  last_signal_at: string;
}

export interface ClusterResult {
  storiesCreated: number;
  storiesUpdated: number;
  signalsClustered: number;
}

// ─── Confirmation + importance ─────────────────────────────────────────────

export type Confirmation = 'confirmed' | 'reported' | 'unconfirmed' | 'speculation';

/**
 * What we are willing to say about a claim's truth, derived only from who is
 * carrying it. Never from how exciting it sounds (#13, #51).
 */
export function confirmationOf(signals: SignalRow[]): Confirmation {
  const tiers = signals.map(s => s.raw?.tier ?? 'community');
  const publishers = new Set(signals.map(s => publisherOf(s)));

  if (tiers.includes('official')) return 'confirmed';
  // Two publishers that are not each other's syndication carry a report.
  if (tiers.filter(t => t === 'trusted').length >= 1 && publishers.size >= 2) return 'reported';
  if (tiers.includes('trusted')) return 'unconfirmed';
  return 'speculation';
}

/**
 * Google News items are re-publications; the publisher is the outlet, not
 * Google. Counting three Google queries as three independent confirmations
 * would let one blog post masquerade as a corroborated fact.
 */
function publisherOf(s: SignalRow): string {
  if (s.source_key.startsWith('gnews_')) {
    try { return new URL(s.url).hostname.replace(/^www\./, ''); } catch { return s.source_key; }
  }
  return s.source_key;
}

const RELEASE_SIGNALS = /\b(release date|launch date|out now|available now|delay|delayed|postpon|pre-?order|price|edition)\w*/i;
const OFFICIAL_ACT    = /\b(announc|confirm|reveal|unveil|trailer|statement)\w*/i;

/**
 * How much a story with this many independent publishers is allowed to score.
 *
 * Without this, event keywords alone carried single-source items to the top:
 * "Godzilla Remaster Devs Explain Why They Aren't Worried About Releasing Near
 * GTA 6" reached 87 on one outlet's say-so, outranking a genuinely
 * corroborated story. Corroboration is not a bonus to be outweighed by
 * excitable wording — it is the ceiling on how loud a story is allowed to be.
 */
function ceilingFor(publisherCount: number): number {
  if (publisherCount >= 3) return 100;
  if (publisherCount === 2) return 78;
  return 58;
}

export function importanceOf(signals: SignalRow[], gamePriority: number): number {
  const text = signals.map(s => `${s.title} ${s.summary ?? ''}`).join(' ');
  const publishers = new Set(signals.map(publisherOf));
  const bestReliability = Math.max(...signals.map(s => s.raw?.reliability ?? 40));

  // An official source needs no corroboration — Rockstar is the primary source
  // for Rockstar's own announcements.
  const hasOfficial = signals.some(s => s.raw?.tier === 'official');

  let score = 0;
  // Who is saying it — the largest single term, because an official source is
  // the difference between news and chatter.
  score += bestReliability * 0.4;
  // How many independent outlets picked it up, with diminishing returns: the
  // 8th aggregator adds nothing the 3rd did not.
  score += Math.min(25, Math.log2(publishers.size + 1) * 12);
  // What kind of event it is.
  if (RELEASE_SIGNALS.test(text)) score += 18;
  if (OFFICIAL_ACT.test(text))    score += 12;
  // Which game — GTA VI outranks a Chinatown Wars retrospective.
  score += (gamePriority / 100) * 15;
  // Velocity: several outlets inside three hours means it is breaking now.
  const recent = signals.filter(s => s.published_at && Date.now() - Date.parse(s.published_at) < 3 * 3600_000);
  if (recent.length >= 3) score += 10;

  // Damp stories where GTA is mentioned but is not the subject.
  const lead = leadSignal(signals);
  score *= subjectFocus(lead.title, lead.game_key);

  const ceiling = hasOfficial ? 100 : ceilingFor(publishers.size);
  return Math.max(0, Math.min(ceiling, Math.round(score)));
}

// ─── Main entry ────────────────────────────────────────────────────────────

export async function clusterSignals(limit = 200): Promise<ClusterResult> {
  const sb = createAdminClient();
  const result: ClusterResult = { storiesCreated: 0, storiesUpdated: 0, signalsClustered: 0 };

  const { data: rawSignals, error } = await sb
    .from('signals')
    .select('id, source_key, title, summary, url, game_key, relevance, published_at, raw')
    .eq('state', 'new')
    .order('published_at', { ascending: false })
    .limit(limit);

  if (error) throw new Error(`Cannot read signals: ${error.message}`);
  const signals = (rawSignals ?? []) as SignalRow[];
  if (signals.length === 0) return result;

  const since = new Date(Date.now() - STORY_WINDOW_HOURS * 3600_000).toISOString();
  const { data: openStories } = await sb
    .from('stories')
    .select('id, headline, game_key, status, signal_count, last_signal_at')
    .gte('last_signal_at', since)
    .not('status', 'in', '("rejected","archived")')
    .order('last_signal_at', { ascending: false })
    .limit(200);

  const stories = (openStories ?? []) as StoryRow[];
  const storyTokens = new Map(stories.map(s => [s.id, tokenize(s.headline)]));

  const gamePriorities = await loadGamePriorities();

  // ── Pass 1: group the new signals among themselves ──────────────────────
  const groups: SignalRow[][] = [];
  const groupTokens: Set<string>[] = [];

  for (const signal of signals) {
    const tokens = tokenize(signal.title);
    if (tokens.size === 0) continue;

    let placed = false;
    for (let i = 0; i < groups.length; i++) {
      if (similarity(tokens, groupTokens[i]) >= SAME_EVENT) {
        groups[i].push(signal);
        // The group's fingerprint is the union of its members, so a cluster
        // grows to match paraphrases the seed headline alone would miss.
        for (const t of tokens) groupTokens[i].add(t);
        placed = true;
        break;
      }
    }
    if (!placed) { groups.push([signal]); groupTokens.push(new Set(tokens)); }
  }

  // ── Pass 2: attach each group to an existing story, or open a new one ───
  for (let i = 0; i < groups.length; i++) {
    const group = groups[i];
    const tokens = groupTokens[i];

    let match: StoryRow | undefined;
    let bestScore = SAME_EVENT;
    for (const story of stories) {
      const score = similarity(tokens, storyTokens.get(story.id)!);
      if (score >= bestScore) { bestScore = score; match = story; }
    }

    try {
      if (match) {
        await attachToStory(match, group, gamePriorities);
        result.storiesUpdated++;
      } else {
        const created = await createStory(group, gamePriorities);
        if (created) {
          stories.push(created);
          storyTokens.set(created.id, tokens);
          result.storiesCreated++;
        }
      }
      result.signalsClustered += group.length;
    } catch (err) {
      await logWarn('cluster', 'group failed', {
        headline: group[0].title, error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  await logInfo('cluster', 'clustering complete', { ...result, groups: groups.length, signals: signals.length });
  return result;
}

async function loadGamePriorities(): Promise<Map<string, number>> {
  const { data } = await createAdminClient().from('games').select('key, priority');
  return new Map((data ?? []).map(g => [g.key as string, g.priority as number]));
}

/** The headline that best represents a cluster: the most reliable source's. */
function leadSignal(group: SignalRow[]): SignalRow {
  return [...group].sort((a, b) => {
    const ra = a.raw?.reliability ?? 0;
    const rb = b.raw?.reliability ?? 0;
    if (rb !== ra) return rb - ra;
    // Prefer a real outlet over an aggregator's copy of the same piece.
    const aa = a.source_key.startsWith('gnews_') ? 1 : 0;
    const ab = b.source_key.startsWith('gnews_') ? 1 : 0;
    return aa - ab;
  })[0];
}

async function createStory(group: SignalRow[], priorities: Map<string, number>): Promise<StoryRow | null> {
  const sb = createAdminClient();
  const lead = leadSignal(group);
  const gameKey = lead.game_key ?? group.find(s => s.game_key)?.game_key ?? 'gta_series';
  const publishers = new Set(group.map(publisherOf));

  const { data, error } = await sb
    .from('stories')
    .insert({
      // A content fingerprint, not a random id: if two sweeps somehow race on
      // the same event the unique index collapses them instead of publishing
      // twice.
      dedup_key: dedupKey(lead.title, gameKey),
      headline: lead.title.slice(0, 400),
      game_key: gameKey,
      content_type: 'news',
      confirmation: confirmationOf(group),
      importance: importanceOf(group, priorities.get(gameKey) ?? 50),
      signal_count: group.length,
      independent_sources: publishers.size,
      status: 'open',
      first_seen_at: earliest(group),
      last_signal_at: latest(group),
    })
    .select('id, headline, game_key, status, signal_count, last_signal_at')
    .single();

  if (error) {
    // Unique violation means a concurrent worker created it — attach instead.
    if (error.code === '23505') {
      const { data: existing } = await sb
        .from('stories').select('id, headline, game_key, status, signal_count, last_signal_at')
        .eq('dedup_key', dedupKey(lead.title, gameKey)).single();
      if (existing) {
        await attachToStory(existing as StoryRow, group, priorities);
        return null;
      }
    }
    throw new Error(`story insert failed: ${error.message}`);
  }

  await sb.from('signals')
    .update({ story_id: data.id, state: 'clustered' })
    .in('id', group.map(s => s.id));

  return data as StoryRow;
}

async function attachToStory(story: StoryRow, group: SignalRow[], priorities: Map<string, number>): Promise<void> {
  const sb = createAdminClient();

  await sb.from('signals')
    .update({ story_id: story.id, state: 'clustered' })
    .in('id', group.map(s => s.id));

  // Recompute from every signal the story now holds, not just the new ones —
  // confirmation is a property of the whole evidence set.
  const { data: all } = await sb
    .from('signals')
    .select('id, source_key, title, summary, url, game_key, relevance, published_at, raw')
    .eq('story_id', story.id);

  const allSignals = (all ?? []) as SignalRow[];
  const gameKey = story.game_key ?? 'gta_series';
  const publishers = new Set(allSignals.map(publisherOf));

  // A published story that gains new signals goes to 'updating', which is what
  // sends it to the refresh path rather than the write path — the difference
  // between updating our piece and publishing a second one about the same
  // event (#164).
  const nextStatus = story.status === 'published' ? 'updating' : story.status;

  await sb.from('stories').update({
    confirmation: confirmationOf(allSignals),
    importance: importanceOf(allSignals, priorities.get(gameKey) ?? 50),
    signal_count: allSignals.length,
    independent_sources: publishers.size,
    last_signal_at: latest(group),
    status: nextStatus,
    updated_at: new Date().toISOString(),
  }).eq('id', story.id);
}

function dedupKey(title: string, gameKey: string): string {
  const core = [...tokenize(title)].sort().slice(0, 8).join('-');
  return `${gameKey}:${core}`.slice(0, 200);
}

function earliest(group: SignalRow[]): string {
  const times = group.map(s => (s.published_at ? Date.parse(s.published_at) : Date.now()));
  return new Date(Math.min(...times)).toISOString();
}

function latest(group: SignalRow[]): string {
  const times = group.map(s => (s.published_at ? Date.parse(s.published_at) : Date.now()));
  return new Date(Math.max(...times)).toISOString();
}
