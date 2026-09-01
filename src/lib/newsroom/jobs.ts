/**
 * The job queue.
 *
 * Long AI work does not belong inside an HTTP request, and it especially does
 * not belong inside a Netlify background function that has already answered
 * 202 — that combination is how this project lost seventeen days of publishing
 * to an error nobody could see. Work is queued here, claimed atomically, and
 * every attempt leaves a row behind.
 *
 * Two properties do the heavy lifting:
 *   * `claim_jobs` uses FOR UPDATE SKIP LOCKED, so two workers running at once
 *     never take the same job.
 *   * `idempotency_key` is UNIQUE, so enqueueing the same work twice is a
 *     no-op rather than a second article, a second tweet or a second
 *     translation group (#68).
 */

import { createAdminClient } from '../supabase/admin';
import { logInfo, logWarn, logError, errMessage } from './log';

export type JobKind =
  | 'write_story'
  | 'translate_article'
  | 'social_article'
  | 'refresh_article'
  | 'link_entities'
  | 'evergreen_topic';

export interface Job {
  id: string;
  kind: JobKind;
  payload: Record<string, unknown>;
  attempts: number;
  max_attempts: number;
}

export interface EnqueueOptions {
  /** Makes the enqueue idempotent. Strongly recommended for everything. */
  idempotencyKey?: string;
  priority?: number;
  runAfterSeconds?: number;
  maxAttempts?: number;
}

export async function enqueue(
  kind: JobKind,
  payload: Record<string, unknown>,
  opts: EnqueueOptions = {},
): Promise<string | null> {
  const sb = createAdminClient();
  const runAfter = new Date(Date.now() + (opts.runAfterSeconds ?? 0) * 1000).toISOString();

  const { data, error } = await sb
    .from('jobs')
    .insert({
      kind,
      idempotency_key: opts.idempotencyKey ?? null,
      payload,
      priority: opts.priority ?? 50,
      run_after: runAfter,
      max_attempts: opts.maxAttempts ?? 3,
    })
    .select('id')
    .single();

  if (error) {
    // 23505 is the unique violation on idempotency_key: the work is already
    // queued or already done. That is success, not failure.
    if (error.code === '23505') return null;
    await logWarn('jobs', `enqueue failed for ${kind}`, { error: error.message });
    return null;
  }
  return data.id as string;
}

/** Claim up to `limit` runnable jobs. Atomic across concurrent workers. */
export async function claimJobs(kinds: JobKind[] | null, limit: number, worker: string): Promise<Job[]> {
  const { data, error } = await createAdminClient().rpc('claim_jobs', {
    p_kinds: kinds,
    p_limit: limit,
    p_worker: worker,
  });
  if (error) throw new Error(`claim_jobs failed: ${error.message}`);
  return (data ?? []) as Job[];
}

export async function completeJob(jobId: string, result: Record<string, unknown> = {}): Promise<void> {
  await createAdminClient().from('jobs').update({
    status: 'completed',
    finished_at: new Date().toISOString(),
    result,
    error: null,
  }).eq('id', jobId);
}

/**
 * Record a failure and decide whether it gets another go.
 *
 * Backoff is exponential with jitter. Without the jitter, a batch of jobs that
 * failed together on a provider outage retries together, recreating the same
 * thundering herd that caused the outage response in the first place.
 */
export async function failJob(job: Job, err: unknown): Promise<void> {
  const sb = createAdminClient();
  const message = errMessage(err);
  const exhausted = job.attempts >= job.max_attempts;

  if (exhausted) {
    await sb.from('jobs').update({
      status: 'failed',
      finished_at: new Date().toISOString(),
      error: message.slice(0, 2000),
    }).eq('id', job.id);
    await logError('jobs', `${job.kind} failed permanently after ${job.attempts} attempts`, {
      error: message, payload: job.payload,
    }, job.id);
    return;
  }

  const backoffMs = Math.min(30 * 60_000, 2 ** job.attempts * 60_000) * (0.75 + Math.random() * 0.5);
  await sb.from('jobs').update({
    status: 'retrying',
    run_after: new Date(Date.now() + backoffMs).toISOString(),
    error: message.slice(0, 2000),
    locked_at: null,
    locked_by: null,
  }).eq('id', job.id);

  await logWarn('jobs', `${job.kind} attempt ${job.attempts} failed, retrying`, {
    error: message, retryInMinutes: Math.round(backoffMs / 60_000),
  }, job.id);
}

/**
 * Release jobs whose worker died mid-flight.
 *
 * A function that is killed at its timeout leaves its rows in 'running'
 * forever; without this they are simply lost. Anything locked for longer than
 * any single invocation could legitimately take is assumed dead.
 */
export async function reclaimStuckJobs(olderThanMinutes = 20): Promise<number> {
  const sb = createAdminClient();
  const cutoff = new Date(Date.now() - olderThanMinutes * 60_000).toISOString();

  const { data } = await sb
    .from('jobs')
    .update({ status: 'retrying', locked_at: null, locked_by: null, run_after: new Date().toISOString() })
    .eq('status', 'running')
    .lt('locked_at', cutoff)
    .select('id');

  const count = data?.length ?? 0;
  if (count > 0) await logInfo('jobs', `reclaimed ${count} stuck jobs`);
  return count;
}

/**
 * Give permanently-failed jobs another chance, some time later.
 *
 * Necessary because `idempotency_key` is UNIQUE: once a story's write job is
 * marked `failed`, `enqueue` can never create another one, so the story is
 * stuck forever. That is correct behaviour for a job that failed on its own
 * merits and wrong for one that failed on a provider outage — and the queue
 * cannot tell the two apart at the time.
 *
 * A stale Gemini key made this concrete: eight jobs exhausted their attempts
 * inside a few minutes, and clearing them by hand would have been the exact
 * daily maintenance this system exists to avoid.
 *
 * So: after a cooling-off period, failed jobs go back to the queue — but only
 * to a hard ceiling on total attempts, so a genuinely broken job retries a
 * bounded number of times and then stays failed for a human to look at.
 */
export async function reviveFailedJobs(olderThanMinutes = 30, attemptCeiling = 9): Promise<number> {
  const sb = createAdminClient();
  const cutoff = new Date(Date.now() - olderThanMinutes * 60_000).toISOString();

  const { data } = await sb
    .from('jobs')
    .update({ status: 'retrying', run_after: new Date().toISOString(), locked_at: null, locked_by: null })
    .eq('status', 'failed')
    .lt('finished_at', cutoff)
    .lt('attempts', attemptCeiling)
    .select('id, kind');

  const count = data?.length ?? 0;
  if (count > 0) {
    await logInfo('jobs', `revived ${count} failed jobs for another attempt`, {
      kinds: [...new Set((data ?? []).map(j => j.kind as string))],
    });
  }
  return count;
}

export interface QueueHealth {
  queued: number; running: number; retrying: number; failed: number; completedLastHour: number;
}

export async function queueHealth(): Promise<QueueHealth> {
  const sb = createAdminClient();
  const hourAgo = new Date(Date.now() - 3600_000).toISOString();

  const counts = await Promise.all([
    sb.from('jobs').select('*', { count: 'exact', head: true }).eq('status', 'queued'),
    sb.from('jobs').select('*', { count: 'exact', head: true }).eq('status', 'running'),
    sb.from('jobs').select('*', { count: 'exact', head: true }).eq('status', 'retrying'),
    sb.from('jobs').select('*', { count: 'exact', head: true }).eq('status', 'failed'),
    sb.from('jobs').select('*', { count: 'exact', head: true }).eq('status', 'completed').gte('finished_at', hourAgo),
  ]);

  return {
    queued: counts[0].count ?? 0,
    running: counts[1].count ?? 0,
    retrying: counts[2].count ?? 0,
    failed: counts[3].count ?? 0,
    completedLastHour: counts[4].count ?? 0,
  };
}
