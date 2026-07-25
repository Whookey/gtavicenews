/** True for transient errors worth retrying (model overload/rate limit) — not for bad prompts/schema. */
export function isTransientError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return /"code":\s*(503|429|500)/.test(msg) || /UNAVAILABLE|RESOURCE_EXHAUSTED|overloaded/i.test(msg);
}

/** Retries a Gemini call up to 3 times with exponential backoff — daily cron
 * runs otherwise die on Google's frequent transient "high demand" 503s. */
export async function withRetry<T>(fn: () => Promise<T>, label: string): Promise<T> {
  const delays = [1000, 3000, 8000];
  for (let attempt = 0; ; attempt++) {
    try {
      return await fn();
    } catch (err) {
      if (attempt >= delays.length || !isTransientError(err)) throw err;
      console.warn(`[Pipeline] ${label} failed transiently (attempt ${attempt + 1}), retrying in ${delays[attempt]}ms:`, err instanceof Error ? err.message : err);
      await new Promise(r => setTimeout(r, delays[attempt]));
    }
  }
}
