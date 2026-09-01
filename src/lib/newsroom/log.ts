/**
 * Newsroom observability.
 *
 * The old pipeline's failure mode was invisibility: a background function
 * returns 202 the moment it starts, so anything that went wrong afterwards
 * existed only in a Netlify log nobody reads. Every stage writes here instead,
 * and the admin dashboard reads it back.
 */

import { createAdminClient } from '../supabase/admin';

export type Stage =
  | 'monitor' | 'ingest' | 'cluster' | 'score' | 'brief' | 'retrieve'
  | 'write' | 'factcheck' | 'seo' | 'media' | 'translate' | 'publish'
  | 'refresh' | 'social' | 'gaps' | 'jobs' | 'analytics';

export type Level = 'debug' | 'info' | 'warn' | 'error';

export async function log(
  stage: Stage,
  level: Level,
  message: string,
  data: Record<string, unknown> = {},
  refId?: string,
): Promise<void> {
  const line = `[${stage}] ${message}`;
  if (level === 'error') console.error(line, data);
  else if (level === 'warn') console.warn(line, data);
  else console.log(line, data);

  try {
    await createAdminClient().from('newsroom_events').insert({
      stage, level, message: message.slice(0, 2000), ref_id: refId ?? null, data,
    });
  } catch {
    // Never let the audit trail break the work it is auditing.
  }
}

export const logInfo  = (s: Stage, m: string, d?: Record<string, unknown>, r?: string) => log(s, 'info', m, d ?? {}, r);
export const logWarn  = (s: Stage, m: string, d?: Record<string, unknown>, r?: string) => log(s, 'warn', m, d ?? {}, r);
export const logError = (s: Stage, m: string, d?: Record<string, unknown>, r?: string) => log(s, 'error', m, d ?? {}, r);

export function errMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}
