/**
 * AI cost ledger.
 *
 * Deliberately fire-and-forget: a failed bookkeeping insert must never take
 * down the article that was successfully generated. Callers `void` this.
 *
 * Relative imports, not "@/" — this module is reachable from the Netlify
 * function bundle, which does not read Next's tsconfig paths.
 */

import { createAdminClient } from '../supabase/admin';

export interface UsageRecord {
  provider: string;
  model: string;
  task: string;
  promptVersion?: string;
  inputTokens: number;
  outputTokens: number;
  costUsd: number;
  refId?: string;
  ok: boolean;
}

export async function recordUsage(u: UsageRecord): Promise<void> {
  try {
    await createAdminClient().from('ai_usage').insert({
      provider: u.provider,
      model: u.model,
      task: u.task,
      prompt_version: u.promptVersion ?? null,
      input_tokens: u.inputTokens,
      output_tokens: u.outputTokens,
      est_cost_usd: Number(u.costUsd.toFixed(6)),
      ref_id: u.refId ?? null,
      ok: u.ok,
    });
  } catch {
    // Ledger loss is an accounting gap, not an outage.
  }
}

/** Spend over a window, for the admin dashboard and cost guards. */
export async function usageSummary(hours = 24): Promise<{
  calls: number; inputTokens: number; outputTokens: number; costUsd: number; failures: number;
}> {
  const sb = createAdminClient();
  const since = new Date(Date.now() - hours * 3600_000).toISOString();
  const { data } = await sb
    .from('ai_usage')
    .select('input_tokens, output_tokens, est_cost_usd, ok')
    .gte('at', since);

  const rows = data ?? [];
  return {
    calls: rows.length,
    inputTokens:  rows.reduce((s, r) => s + (r.input_tokens ?? 0), 0),
    outputTokens: rows.reduce((s, r) => s + (r.output_tokens ?? 0), 0),
    costUsd: Number(rows.reduce((s, r) => s + Number(r.est_cost_usd ?? 0), 0).toFixed(4)),
    failures: rows.filter(r => !r.ok).length,
  };
}
