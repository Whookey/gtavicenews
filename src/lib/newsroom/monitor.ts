/**
 * Source monitoring — the front door of the newsroom.
 *
 * Replaces the old model entirely. The previous pipeline woke at 09:00, picked
 * a topic off a hard-coded rotation, and asked a model to go find something
 * about it. That produces articles on a timetable, not news: it cannot notice
 * that Rockstar posted something at 14:07, and it cannot tell a real event
 * from a slow news day, so it wrote either way.
 *
 * This polls real feeds continuously and lets what it finds decide whether
 * there is anything to write at all (#162). Everything downstream — clustering,
 * scoring, writing — operates on things that actually happened.
 *
 * Politeness is not optional:
 *   * conditional GET (ETag / If-Modified-Since) so an unchanged feed costs
 *     one 304 rather than a full body
 *   * an honest User-Agent naming the bot and a contact page
 *   * per-source `poll_seconds` respected, so nothing is hit more often than
 *     its own cadence justifies
 *   * a failing source backs off geometrically instead of being retried hard
 */

import { createAdminClient } from '../supabase/admin';
import { parseFeed, normalizeGoogleNews, type FeedItem, type FeedKind } from './feeds';
import { logInfo, logWarn, errMessage } from './log';

const USER_AGENT = 'Mozilla/5.0 (compatible; GTAViceNewsBot/2.0; +https://gtavicenews.com/about)';

interface SourceRow {
  id: string;
  key: string;
  name: string;
  endpoint: string;
  kind: FeedKind;
  tier: string;
  reliability: number;
  game_hints: string[];
  poll_seconds: number;
  last_polled_at: string | null;
  fail_streak: number;
  etag: string | null;
  last_modified: string | null;
}

// ─── Relevance: a free keyword pass before any model is involved ───────────
//
// A general gaming feed carries ~50 items an hour and maybe two concern GTA.
// Sending all 50 to a model to ask "is this about GTA?" would cost more per
// day than the articles do. String matching answers it for nothing, and only
// what survives is worth a model call.

const GAME_PATTERNS: Array<{ game: string; weight: number; re: RegExp }> = [
  { game: 'gta6',       weight: 100, re: /\b(gta\s*6|gta\s*vi|grand theft auto\s*(6|vi))\b/i },
  { game: 'gta_online', weight: 70,  re: /\bgta\s*online\b/i },
  { game: 'gta5',       weight: 60,  re: /\b(gta\s*5|gta\s*v|grand theft auto\s*(5|v))\b(?!\s*i)/i },
  { game: 'gta_sa',     weight: 55,  re: /\b(san andreas|gta\s*sa)\b/i },
  { game: 'gta_vc',     weight: 55,  re: /\bvice city\b/i },
  { game: 'gta4',       weight: 50,  re: /\b(gta\s*4|gta\s*iv|grand theft auto\s*(4|iv))\b/i },
  { game: 'gta3',       weight: 45,  re: /\b(gta\s*3|gta\s*iii|grand theft auto\s*(3|iii))\b/i },
  { game: 'gta_cw',     weight: 35,  re: /\bchinatown wars\b/i },
  { game: 'gta_lcs',    weight: 35,  re: /\bliberty city stories\b/i },
  { game: 'gta_vcs',    weight: 35,  re: /\bvice city stories\b/i },
  { game: 'rockstar',   weight: 45,  re: /\b(rockstar games|rockstar north|take-?two)\b/i },
  { game: 'gta_series', weight: 40,  re: /\bgrand theft auto\b/i },
];

/** Words that mark a *development*, as opposed to another opinion column. */
const EVENT_BOOSTS: Array<{ bonus: number; re: RegExp }> = [
  { bonus: 25, re: /\b(announc|confirm|reveal|release date|launch|delay|postpon|out now|available now)\w*/i },
  { bonus: 20, re: /\b(trailer|gameplay|screenshot|preview|footage)\b/i },
  { bonus: 15, re: /\b(price|pricing|edition|pre-?order|system requirements|specs)\b/i },
  { bonus: 15, re: /\b(update|patch|dlc|expansion|event|season)\b/i },
  { bonus: 10, re: /\b(interview|statement|report|leak|rumou?r)\b/i },
];

/** Recurring noise that reads as GTA news and never is. */
const NEGATIVE = /\b(cheat|mod menu|modded account|money drop|recovery service|casino bonus|free download|apk|crack|giveaway|coupon)\b/i;

export interface Relevance { score: number; gameKey: string | null }

export function scoreRelevance(title: string, summary = ''): Relevance {
  const text = `${title} ${summary}`;
  if (NEGATIVE.test(text)) return { score: 0, gameKey: null };

  let best: { game: string; weight: number; re: RegExp } | null = null;
  for (const p of GAME_PATTERNS) {
    if (p.re.test(text) && (!best || p.weight > best.weight)) {
      best = { game: p.game, weight: p.weight, re: p.re };
    }
  }
  if (!best) return { score: 0, gameKey: null };

  // A GTA mention in the body but not the headline almost always means the
  // article is about something else. Live examples from the first sweep:
  // "Leaked DLSS 5 Mod Shows How Nvidia's AI Filter Can Mess With Your Games"
  // and "Fable Reboot's Main Story Is About 20 Hours Long" both name GTA 6 in
  // passing and both scored high enough to become stories. Discounting them
  // below the floor drops them instead of asking an editor to notice later.
  if (!best.re.test(title)) {
    return { score: Math.round(best.weight * 0.35), gameKey: best.game };
  }

  let score = best.weight;
  for (const b of EVENT_BOOSTS) if (b.re.test(text)) score += b.bonus;

  return { score: Math.min(100, score), gameKey: best.game };
}

/**
 * Where in the headline the game is named.
 *
 * "GTA 6 Removes Its Most Hated Sprint Mechanic" is about GTA VI. "Squadron 42
 * delayed to 2027, with Star Citizen dev blaming GTA 6" is about Squadron 42.
 * Both match the same pattern; what separates them is that the second names
 * GTA only after its real subject. Returns 1 when GTA leads, 0.5 when it
 * trails — used to damp the importance of adjacent-industry stories.
 */
export function subjectFocus(title: string, gameKey: string | null): number {
  if (!gameKey) return 0.5;
  const pattern = GAME_PATTERNS.find(p => p.game === gameKey);
  const at = pattern ? title.search(pattern.re) : -1;
  if (at < 0) return 0.5;
  return at <= Math.max(18, title.length * 0.35) ? 1 : 0.5;
}

// ─── Polling ───────────────────────────────────────────────────────────────

export interface MonitorResult {
  sourcesPolled: number;
  sourcesUnchanged: number;
  sourcesFailed: number;
  itemsSeen: number;
  signalsNew: number;
}

/**
 * Poll every source whose cadence is due.
 *
 * `force` ignores the cadence — used by the admin "check now" action and by
 * launch mode, where waiting 15 minutes to notice a Rockstar post is the
 * whole failure we are designing against.
 */
export async function monitorSources(opts: { force?: boolean; limit?: number } = {}): Promise<MonitorResult> {
  const sb = createAdminClient();
  const result: MonitorResult = {
    sourcesPolled: 0, sourcesUnchanged: 0, sourcesFailed: 0, itemsSeen: 0, signalsNew: 0,
  };

  const { data: sources, error } = await sb
    .from('news_sources')
    .select('*')
    .eq('is_active', true)
    .order('reliability', { ascending: false })
    .limit(opts.limit ?? 40);

  if (error) throw new Error(`Cannot read news_sources: ${error.message}`);

  const due = (sources ?? []).filter(s => opts.force || isDue(s as SourceRow));

  // Sources are independent and mostly I/O — polling them in parallel turns a
  // 40-source sweep from minutes into seconds, which is what makes a 5-minute
  // cadence affordable at all.
  const outcomes = await Promise.allSettled(
    due.map(s => pollSource(s as SourceRow)),
  );

  for (const o of outcomes) {
    if (o.status === 'rejected') { result.sourcesFailed++; continue; }
    const r = o.value;
    if (r.unchanged) result.sourcesUnchanged++;
    else result.sourcesPolled++;
    if (r.failed) result.sourcesFailed++;
    result.itemsSeen  += r.itemsSeen;
    result.signalsNew += r.signalsNew;
  }

  await logInfo('monitor', 'sweep complete', { ...result, due: due.length });
  return result;
}

function isDue(s: SourceRow): boolean {
  if (!s.last_polled_at) return true;
  const age = Date.now() - new Date(s.last_polled_at).getTime();
  // Geometric backoff on a broken source: 1x, 2x, 4x ... capped at 16x its
  // normal interval. A feed that has 404'd all week should not be hit every
  // five minutes forever.
  const backoff = Math.min(2 ** Math.max(0, s.fail_streak), 16);
  return age >= s.poll_seconds * 1000 * backoff;
}

interface PollOutcome { unchanged: boolean; failed: boolean; itemsSeen: number; signalsNew: number }

async function pollSource(source: SourceRow): Promise<PollOutcome> {
  const sb = createAdminClient();
  const out: PollOutcome = { unchanged: false, failed: false, itemsSeen: 0, signalsNew: 0 };
  const now = new Date().toISOString();

  try {
    const headers: Record<string, string> = {
      'user-agent': USER_AGENT,
      accept: 'application/rss+xml, application/atom+xml, application/xml, application/json;q=0.9, text/xml;q=0.9, */*;q=0.5',
    };
    if (source.etag) headers['if-none-match'] = source.etag;
    if (source.last_modified) headers['if-modified-since'] = source.last_modified;

    const res = await fetch(source.endpoint, {
      headers,
      redirect: 'follow',
      signal: AbortSignal.timeout(20_000),
    });

    if (res.status === 304) {
      await sb.from('news_sources').update({
        last_polled_at: now, last_ok_at: now, fail_streak: 0, last_error: null,
      }).eq('id', source.id);
      out.unchanged = true;
      return out;
    }

    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const body = await res.text();
    let items = parseFeed(source.kind, body);
    if (source.key.startsWith('gnews_')) items = items.map(normalizeGoogleNews);

    out.itemsSeen = items.length;
    if (items.length === 0) throw new Error('feed parsed to zero items');

    out.signalsNew = await ingestItems(source, items);

    await sb.from('news_sources').update({
      last_polled_at: now,
      last_ok_at: now,
      fail_streak: 0,
      last_error: null,
      etag: res.headers.get('etag'),
      last_modified: res.headers.get('last-modified'),
    }).eq('id', source.id);

    return out;
  } catch (err) {
    out.failed = true;
    const message = errMessage(err);
    await sb.from('news_sources').update({
      last_polled_at: now,
      fail_streak: source.fail_streak + 1,
      last_error: message.slice(0, 500),
    }).eq('id', source.id);
    await logWarn('monitor', `source ${source.key} failed`, { error: message, streak: source.fail_streak + 1 });
    return out;
  }
}

/** How relevant an item must be before it is even stored. */
const RELEVANCE_FLOOR = 40;

/** Nothing older than this is news; back-catalogue items in a feed are noise. */
const MAX_ITEM_AGE_DAYS = 5;

async function ingestItems(source: SourceRow, items: FeedItem[]): Promise<number> {
  const sb = createAdminClient();
  const cutoff = Date.now() - MAX_ITEM_AGE_DAYS * 86_400_000;

  const rows = items.flatMap(item => {
    const { score, gameKey } = scoreRelevance(item.title, item.summary);
    if (score < RELEVANCE_FLOOR) return [];

    // An undated item is treated as "now" — feeds omit dates more often than
    // they backdate, and dropping them loses real breaking items.
    const published = item.publishedAt ? Date.parse(item.publishedAt) : Date.now();
    if (published < cutoff) return [];

    return [{
      source_id: source.id,
      source_key: source.key,
      external_id: item.externalId.slice(0, 500),
      url: item.url,
      title: item.title.slice(0, 500),
      summary: item.summary?.slice(0, 2000) ?? null,
      author: item.author?.slice(0, 200) ?? null,
      image_url: item.imageUrl ?? null,
      published_at: new Date(published).toISOString(),
      game_key: gameKey,
      relevance: score,
      state: 'new' as const,
      raw: { tier: source.tier, reliability: source.reliability },
    }];
  });

  if (rows.length === 0) return 0;

  // ON CONFLICT DO NOTHING on (source_key, external_id) is the idempotency
  // guarantee: re-polling a feed that has not changed inserts nothing, so the
  // same item can never become two stories (#68).
  const { data, error } = await sb
    .from('signals')
    .upsert(rows, { onConflict: 'source_key,external_id', ignoreDuplicates: true })
    .select('id');

  if (error) {
    await logWarn('ingest', `insert failed for ${source.key}`, { error: error.message });
    return 0;
  }
  return data?.length ?? 0;
}
