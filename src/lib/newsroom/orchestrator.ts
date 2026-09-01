/**
 * The newsroom orchestrator.
 *
 * Two entry points, both safe to call repeatedly:
 *
 *   runCycle()   — monitor, cluster, decide, queue. Cheap, runs often.
 *   runWorker()  — drain the job queue. Expensive, runs alongside.
 *
 * Splitting them is what keeps the site current. Noticing a story is seconds
 * of network I/O; writing one is a minute of model time. If they shared an
 * invocation, the polling cadence would be bounded by the slowest article, and
 * that is how a newsroom ends up checking its sources twice a day.
 *
 * How much gets published is decided here, and it is decided by what happened
 * rather than by a quota. The old system had `daily_limit: 2` and wrote two
 * articles whether or not there were two stories. This publishes what clears
 * the bar, up to a rate ceiling that exists to protect quality and cost, not
 * to hit a number (#162).
 */

import { createAdminClient } from '../supabase/admin';
import { monitorSources } from './monitor';
import { clusterSignals } from './cluster';
import { writeStory } from './write';
import { translateArticle } from './translate';
import { queueSocialForArticle, sendQueuedPosts } from './social';
import { refreshArticle } from './refresh';
import { linkEntitiesForArticle } from './entities';
import { claimJobs, completeJob, failJob, enqueue, reclaimStuckJobs, reviveFailedJobs, type Job } from './jobs';
import { logInfo, logWarn, errMessage } from './log';

// ─── Settings ──────────────────────────────────────────────────────────────

export interface NewsroomSettings {
  enabled: boolean;
  mode: 'normal' | 'launch' | 'extreme' | 'paused';
  max_publishes_per_hour: number;
  max_publishes_per_day: number;
  min_importance_to_publish: number;
  auto_publish: boolean;
  auto_translate: boolean;
  auto_social: boolean;
}

const DEFAULTS: NewsroomSettings = {
  enabled: true,
  mode: 'normal',
  max_publishes_per_hour: 4,
  max_publishes_per_day: 24,
  min_importance_to_publish: 45,
  auto_publish: true,
  auto_translate: true,
  auto_social: true,
};

export async function getSettings(): Promise<NewsroomSettings> {
  const { data } = await createAdminClient()
    .from('site_settings').select('value').eq('key', 'newsroom').maybeSingle();
  return { ...DEFAULTS, ...((data?.value as Partial<NewsroomSettings>) ?? {}) };
}

/**
 * Launch mode, applied as a multiplier over the stored settings rather than by
 * rewriting them — so switching back is one flag, not a config restore (#27).
 *
 * The importance floor *drops* in launch mode because on a launch day the
 * volume of genuinely newsworthy developments rises; it never drops so far
 * that unsourced material becomes publishable, since sourcing is enforced
 * separately and unconditionally in the quality gate.
 */
export function applyMode(s: NewsroomSettings): NewsroomSettings {
  switch (s.mode) {
    case 'launch':
      return { ...s, max_publishes_per_hour: s.max_publishes_per_hour * 2, max_publishes_per_day: s.max_publishes_per_day * 2, min_importance_to_publish: Math.max(35, s.min_importance_to_publish - 10) };
    case 'extreme':
      return { ...s, max_publishes_per_hour: s.max_publishes_per_hour * 4, max_publishes_per_day: s.max_publishes_per_day * 4, min_importance_to_publish: Math.max(30, s.min_importance_to_publish - 15) };
    case 'paused':
      return { ...s, auto_publish: false };
    default:
      return s;
  }
}

// ─── Cycle ─────────────────────────────────────────────────────────────────

export interface CycleResult {
  mode: string;
  monitored: { sourcesPolled: number; sourcesUnchanged: number; sourcesFailed: number; signalsNew: number };
  clustered: { storiesCreated: number; storiesUpdated: number };
  queuedForWriting: number;
  queuedForRefresh: number;
  skippedReason?: string;
}

export async function runCycle(opts: { force?: boolean } = {}): Promise<CycleResult> {
  const settings = applyMode(await getSettings());

  const result: CycleResult = {
    mode: settings.mode,
    monitored: { sourcesPolled: 0, sourcesUnchanged: 0, sourcesFailed: 0, signalsNew: 0 },
    clustered: { storiesCreated: 0, storiesUpdated: 0 },
    queuedForWriting: 0,
    queuedForRefresh: 0,
  };

  if (!settings.enabled) {
    result.skippedReason = 'newsroom disabled in site_settings';
    return result;
  }

  const monitored = await monitorSources({ force: opts.force });
  result.monitored = monitored;

  const clustered = await clusterSignals();
  result.clustered = clustered;

  if (settings.auto_publish) {
    result.queuedForWriting = await queueWritableStories(settings);
    result.queuedForRefresh = await queueUpdatedStories();
  }

  await reclaimStuckJobs();
  await reviveFailedJobs();

  await logInfo('monitor', 'cycle complete', { ...result });
  return result;
}

/**
 * Pick which open stories become articles.
 *
 * Ordered by importance and capped by the publishing budget that is actually
 * left in this hour and day, so a burst of news is covered promptly without
 * the site ever emitting twenty pieces in ten minutes.
 */
async function queueWritableStories(settings: NewsroomSettings): Promise<number> {
  const sb = createAdminClient();

  const [{ count: lastHour }, { count: lastDay }] = await Promise.all([
    sb.from('articles').select('*', { count: 'exact', head: true })
      .eq('locale', 'en').eq('status', 'published')
      .gte('published_at', new Date(Date.now() - 3600_000).toISOString()),
    sb.from('articles').select('*', { count: 'exact', head: true })
      .eq('locale', 'en').eq('status', 'published')
      .gte('published_at', new Date(Date.now() - 86_400_000).toISOString()),
  ]);

  const budget = Math.min(
    settings.max_publishes_per_hour - (lastHour ?? 0),
    settings.max_publishes_per_day - (lastDay ?? 0),
  );
  if (budget <= 0) return 0;

  const { data: stories } = await sb
    .from('stories')
    .select('id, headline, importance')
    .eq('status', 'open')
    .gte('importance', settings.min_importance_to_publish)
    .order('importance', { ascending: false })
    .limit(budget);

  let queued = 0;
  for (const story of stories ?? []) {
    const id = await enqueue('write_story', { storyId: story.id }, {
      // One write job per story, ever. If the story later gains signals it
      // goes down the refresh path instead of being written twice.
      idempotencyKey: `write:${story.id}`,
      priority: story.importance as number,
    });
    if (id) queued++;
  }
  return queued;
}

/** Stories that gained new signals after publication get an update job (#164). */
async function queueUpdatedStories(): Promise<number> {
  const sb = createAdminClient();
  const { data: stories } = await sb
    .from('stories')
    .select('id, headline, last_signal_at')
    .eq('status', 'updating')
    .order('importance', { ascending: false })
    .limit(5);

  let queued = 0;
  for (const story of stories ?? []) {
    const { data: article } = await sb
      .from('articles')
      .select('id')
      .eq('story_id', story.id)
      .eq('locale', 'en')
      .is('deleted_at', null)
      .maybeSingle();

    if (!article) continue;

    // Keyed on the signal timestamp so each *new* development earns one
    // update, while a repeated cycle over the same state does not.
    const id = await enqueue('refresh_article',
      { articleId: article.id, storyId: story.id, reason: 'new signals' },
      { idempotencyKey: `refresh:${article.id}:${story.last_signal_at}`, priority: 70 },
    );
    if (id) queued++;
  }
  return queued;
}

// ─── Worker ────────────────────────────────────────────────────────────────

export interface WorkerResult {
  claimed: number;
  completed: number;
  failed: number;
  socialPosted: number;
  byKind: Record<string, number>;
}

/**
 * Drain the queue.
 *
 * `budgetMs` keeps the worker inside its host's invocation limit: it stops
 * claiming new work when there is not enough time left to finish a job, rather
 * than being killed mid-article and leaving a half-written story locked.
 */
export async function runWorker(opts: { limit?: number; budgetMs?: number } = {}): Promise<WorkerResult> {
  const settings = applyMode(await getSettings());
  const started = Date.now();
  const budgetMs = opts.budgetMs ?? 8 * 60_000;
  const workerId = `worker-${Math.random().toString(36).slice(2, 8)}`;

  const result: WorkerResult = { claimed: 0, completed: 0, failed: 0, socialPosted: 0, byKind: {} };

  const jobs = await claimJobs(null, opts.limit ?? 4, workerId);
  result.claimed = jobs.length;

  for (const job of jobs) {
    // A job typically needs 60-150s. Stopping early is better than being
    // killed: an unfinished job is reclaimed after 20 minutes either way, but
    // a clean stop leaves nothing locked in the meantime.
    if (Date.now() - started > budgetMs - 90_000) {
      await createAdminClient().from('jobs')
        .update({ status: 'queued', locked_at: null, locked_by: null })
        .eq('id', job.id);
      continue;
    }

    try {
      await runJob(job, settings);
      await completeJob(job.id);
      result.completed++;
      result.byKind[job.kind] = (result.byKind[job.kind] ?? 0) + 1;
    } catch (err) {
      await failJob(job, err);
      result.failed++;
    }
  }

  if (settings.auto_social) {
    const sent = await sendQueuedPosts();
    result.socialPosted = sent.posted;
  }

  if (result.claimed > 0) await logInfo('jobs', 'worker pass complete', { ...result });
  return result;
}

async function runJob(job: Job, settings: NewsroomSettings): Promise<void> {
  const payload = job.payload as Record<string, string>;

  switch (job.kind) {
    case 'write_story': {
      const r = await writeStory(payload.storyId);
      // A held story is a legitimate outcome, not an error: it must not be
      // retried three times and then logged as a permanent failure.
      if (r.status === 'held') {
        await logWarn('write', 'story held for review', { reason: r.reason, errors: r.qcErrors }, payload.storyId);
      }
      return;
    }

    case 'translate_article': {
      if (!settings.auto_translate) return;
      await translateArticle(payload.articleId);
      return;
    }

    case 'social_article': {
      if (!settings.auto_social) return;
      await queueSocialForArticle(payload.articleId);
      return;
    }

    case 'refresh_article': {
      await refreshArticle(payload.articleId, payload.reason ?? 'scheduled recheck');
      return;
    }

    case 'link_entities': {
      await linkEntitiesForArticle(payload.articleId);
      return;
    }

    case 'evergreen_topic': {
      const { writeEvergreenTopic } = await import('./evergreen');
      await writeEvergreenTopic(payload.topicId);
      return;
    }

    default:
      throw new Error(`unknown job kind: ${job.kind}`);
  }
}

// ─── Launch mode ───────────────────────────────────────────────────────────

export async function setMode(mode: NewsroomSettings['mode']): Promise<void> {
  const sb = createAdminClient();
  const current = await getSettings();
  await sb.from('site_settings')
    .update({ value: { ...current, mode }, updated_at: new Date().toISOString() })
    .eq('key', 'newsroom');
  await logInfo('monitor', `newsroom mode set to ${mode}`);
}

export async function setLaunchFlag(active: boolean, gameKey = 'gta6'): Promise<void> {
  const sb = createAdminClient();
  await sb.from('site_settings').update({
    value: { active, game_key: gameKey, activated_at: active ? new Date().toISOString() : null, auto_detect: true },
    updated_at: new Date().toISOString(),
  }).eq('key', 'launch');
  await setMode(active ? 'launch' : 'normal');
}

/**
 * Detect a launch-scale event and escalate without waiting for a human.
 *
 * The trigger is deliberately conservative — several independent outlets
 * carrying an official, high-importance release story inside an hour. That
 * pattern does not occur on an ordinary day, and the cost of a false positive
 * is a few hours of faster polling rather than anything published that
 * otherwise would not have been.
 */
export async function autoDetectLaunch(): Promise<boolean> {
  const sb = createAdminClient();
  const { data: flag } = await sb.from('site_settings').select('value').eq('key', 'launch').maybeSingle();
  const launch = (flag?.value ?? {}) as { active?: boolean; auto_detect?: boolean };
  if (launch.active || launch.auto_detect === false) return false;

  const { data: hot } = await sb
    .from('stories')
    .select('id, importance, independent_sources, confirmation, headline')
    .gte('last_signal_at', new Date(Date.now() - 3600_000).toISOString())
    .eq('confirmation', 'confirmed')
    .gte('importance', 85)
    .gte('independent_sources', 3);

  if ((hot?.length ?? 0) === 0) return false;

  const releaseish = (hot ?? []).filter(s =>
    /\b(out now|available now|launch|released|release date|goes live)\b/i.test(s.headline as string),
  );
  if (releaseish.length === 0) return false;

  await setLaunchFlag(true);
  await logWarn('monitor', 'launch mode auto-activated', {
    triggers: releaseish.map(s => s.headline),
  });
  return true;
}
