/**
 * Lightweight in-memory sliding-window rate limiter.
 *
 * Viva note: Works well inside a single Node.js process or warm serverless
 * container to stop accidental bursts. In multi-region serverless production
 * (many Vercel instances), pair this with distributed rate limiting such as
 * Upstash Redis or Vercel Firewall/WAF rules.
 */

interface Bucket {
  timestamps: number[];
}

const buckets = new Map<string, Bucket>();
const MAX_BUCKETS = 2000;

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAfterSeconds: number;
}

export function checkRateLimit(
  identifier: string,
  maxRequests = 60,
  windowMs = 60_000
): RateLimitResult {
  const now = Date.now();
  const windowStart = now - windowMs;

  // Prevent unbounded memory growth across long-lived containers.
  if (buckets.size > MAX_BUCKETS) {
    for (const [key, value] of buckets.entries()) {
      const fresh = value.timestamps.filter((t) => t > windowStart);
      if (fresh.length === 0) buckets.delete(key);
    }
  }

  const bucket = buckets.get(identifier) ?? { timestamps: [] };
  bucket.timestamps = bucket.timestamps.filter((t) => t > windowStart);

  if (bucket.timestamps.length >= maxRequests) {
    const oldest = bucket.timestamps[0] ?? now;
    const resetAfterSeconds = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    buckets.set(identifier, bucket);
    return {
      allowed: false,
      remaining: 0,
      resetAfterSeconds,
    };
  }

  bucket.timestamps.push(now);
  buckets.set(identifier, bucket);

  return {
    allowed: true,
    remaining: maxRequests - bucket.timestamps.length,
    resetAfterSeconds: Math.ceil(windowMs / 1000),
  };
}

/** Extracts a safe client identifier from Request headers. */
export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip") ?? "local-client";
}
