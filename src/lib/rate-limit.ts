/**
 * Minimal fixed-window rate limiter for the transactional-email endpoints.
 *
 * Scope note, deliberately honest: this counter lives in the memory of a
 * single serverless instance. Netlify may run several concurrently, so the
 * real-world ceiling is (limit x instances), not (limit). That is fine for
 * what it defends against — one client hammering "resend email" and burning
 * Resend quota or spamming a stranger's inbox. It is NOT a defence against a
 * distributed attacker; if that ever matters, move the counter into Postgres
 * or Upstash and keep this signature.
 */

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();

/** Drops expired buckets so a long-lived instance can't grow unbounded. */
function sweep(now: number): void {
  if (buckets.size < 500) return;
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}

export interface RateLimitResult {
  allowed: boolean;
  /** Seconds until the window resets — suitable for a Retry-After header. */
  retryAfter: number;
}

export function rateLimit(key: string, limit: number, windowMs: number): RateLimitResult {
  const now = Date.now();
  sweep(now);

  const bucket = buckets.get(key);

  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfter: 0 };
  }

  if (bucket.count >= limit) {
    return { allowed: false, retryAfter: Math.ceil((bucket.resetAt - now) / 1000) };
  }

  bucket.count += 1;
  return { allowed: true, retryAfter: 0 };
}

/**
 * Best-effort client IP. Netlify sets x-nf-client-connection-ip; the
 * x-forwarded-for fallback takes the first hop, which is the client.
 */
export function clientIp(req: Request): string {
  return (
    req.headers.get('x-nf-client-connection-ip') ??
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    'unknown'
  );
}
