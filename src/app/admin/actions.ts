'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { isAdmin, verifyPassword, setAdminCookie, clearAdminCookie } from '@/lib/admin-auth';
import { setMode, setLaunchFlag, runCycle, type NewsroomSettings } from '@/lib/newsroom/orchestrator';
import { reclaimStuckJobs } from '@/lib/newsroom/jobs';
import { createAdminClient } from '@/lib/supabase/admin';
import { rollbackArticle } from '@/lib/newsroom/publish';

/**
 * Admin mutations.
 *
 * Server actions rather than API routes: the auth check runs inside the same
 * function that does the work, so there is no route sitting there that someone
 * could reach without it. Every one of these re-checks `isAdmin()` — a server
 * action is a public endpoint, and being rendered on an authenticated page is
 * not authentication.
 */

async function requireAdmin(): Promise<void> {
  if (!(await isAdmin())) throw new Error('unauthorized');
}

export async function login(formData: FormData): Promise<void> {
  const password = String(formData.get('password') ?? '');

  if (!verifyPassword(password)) {
    // Deliberately vague and deliberately slow: a precise message plus an
    // instant response is a usable password oracle.
    await new Promise(r => setTimeout(r, 1200));
    redirect('/admin/login?error=1');
  }

  await setAdminCookie();
  redirect('/admin');
}

export async function logout(): Promise<void> {
  await clearAdminCookie();
  redirect('/admin/login');
}

export async function changeMode(mode: NewsroomSettings['mode']): Promise<void> {
  await requireAdmin();
  await setMode(mode);
  revalidatePath('/admin');
}

export async function toggleLaunch(active: boolean): Promise<void> {
  await requireAdmin();
  await setLaunchFlag(active);
  revalidatePath('/admin');
}

/** Run a monitoring cycle now, ignoring per-source cadence. */
export async function triggerCycle(): Promise<void> {
  await requireAdmin();
  await runCycle({ force: true });
  revalidatePath('/admin');
}

/** Put failed jobs back in the queue with their attempt count reset. */
export async function retryFailedJobs(): Promise<void> {
  await requireAdmin();
  const sb = createAdminClient();
  await sb.from('jobs')
    .update({ status: 'queued', attempts: 0, error: null, locked_at: null, locked_by: null, run_after: new Date().toISOString() })
    .eq('status', 'failed');
  await reclaimStuckJobs(0);
  revalidatePath('/admin');
}

export async function rollback(articleId: string, revision: number): Promise<void> {
  await requireAdmin();
  await rollbackArticle(articleId, revision);
  revalidatePath('/admin');
}
