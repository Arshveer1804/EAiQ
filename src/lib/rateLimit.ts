/**
 * Fixed-window, in-memory rate limiter. Works in Edge and Node.
 *
 * Best effort only: state is per server instance, so on serverless it slows
 * abuse rather than guaranteeing a hard cap. For a hard cap behind several
 * instances, back this with a shared store (e.g. Redis / Vercel KV).
 */
const buckets = new Map<string, { count: number; reset: number }>();

export function hit(key: string, limit: number, windowMs: number): { ok: boolean; retryAfter: number } {
  const now = Date.now();
  if (buckets.size > 5000) for (const [k, v] of buckets) if (v.reset <= now) buckets.delete(k);
  const b = buckets.get(key);
  if (!b || b.reset <= now) {
    buckets.set(key, { count: 1, reset: now + windowMs });
    return { ok: true, retryAfter: 0 };
  }
  b.count += 1;
  return b.count <= limit ? { ok: true, retryAfter: 0 } : { ok: false, retryAfter: Math.ceil((b.reset - now) / 1000) };
}

export function clear(key: string) {
  buckets.delete(key);
}
