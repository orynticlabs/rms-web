import { createHash } from "node:crypto";
import { getTenantPool } from "./tenant-db";
import { getRedis } from "./redis";

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds?: number;
}

const hashKey = (key: string) => createHash("sha256").update(key).digest("hex");

/**
 * Redis-backed fixed-window rate limiter (INCR + PEXPIRE, one round trip) — what Redis is for:
 * an ephemeral counter with a TTL, not a row in Postgres. Falls back
 * to the Postgres implementation below if Redis is unreachable, which itself fails open — this
 * must never be the reason a legitimate request gets blocked.
 */
async function checkRateLimitRedis(key: string, maxAttempts: number, windowMs: number): Promise<RateLimitResult | null> {
  const redis = getRedis();
  if (!redis) return null;

  try {
    const redisKey = `ratelimit:${hashKey(key)}`;
    const count = await redis.incr(redisKey);
    if (count === 1) await redis.pexpire(redisKey, windowMs);
    const ttlMs = await redis.pttl(redisKey);
    const retryAfterSeconds = Math.max(1, Math.ceil((ttlMs > 0 ? ttlMs : windowMs) / 1000));
    return count > maxAttempts ? { allowed: false, remaining: 0, retryAfterSeconds } : { allowed: true, remaining: maxAttempts - count };
  } catch (err) {
    console.error("Redis rate limit check failed, falling back to Postgres:", err);
    return null;
  }
}

/**
 * Fallback for when Redis is down — restaurant_cafe_management_os.rate_limits on the local
 * Postgres server (see scripts/migrations/009_local_identity.sql), kept rather than deleted, so
 * a local Redis outage degrades to "a bit slower" instead of "no rate limiting at all".
 */
async function checkRateLimitPostgres(key: string, maxAttempts: number, windowMs: number): Promise<RateLimitResult> {
  try {
    const res = await getTenantPool().query(
      `INSERT INTO restaurant_cafe_management_os.rate_limits (key, count, reset_at)
       VALUES ($1, 1, NOW() + make_interval(secs => $2))
       ON CONFLICT (key) DO UPDATE SET
         count = CASE WHEN rate_limits.reset_at <= NOW() THEN 1 ELSE rate_limits.count + 1 END,
         reset_at = CASE WHEN rate_limits.reset_at <= NOW() THEN NOW() + make_interval(secs => $2) ELSE rate_limits.reset_at END
       RETURNING count, reset_at`,
      [hashKey(key), Math.ceil(windowMs / 1000)],
    );
    const count = Number(res.rows[0].count);
    const retryAfterSeconds = Math.max(1, Math.ceil((new Date(res.rows[0].reset_at).getTime() - Date.now()) / 1000));
    if (Math.random() < 0.01) void getTenantPool().query(`DELETE FROM restaurant_cafe_management_os.rate_limits WHERE reset_at < NOW() - INTERVAL '1 day'`).catch(() => {});
    return count > maxAttempts ? { allowed: false, remaining: 0, retryAfterSeconds } : { allowed: true, remaining: maxAttempts - count };
  } catch (err) {
    // Both backends are down — don't lock everyone out of login over an infra hiccup.
    console.error("Postgres rate limit check failed:", err);
    return { allowed: true, remaining: maxAttempts };
  }
}

/**
 * Rate limiter for auth endpoints (login, GSTIN verify), shared by every server instance.
 * Namespace keys per app (e.g. "restro_login_...") so this doesn't share a bucket with catalog's
 * own equivalent limiter for the same email/IP.
 */
export async function checkRateLimit(key: string, maxAttempts = 7, windowMs = 15 * 60 * 1000): Promise<RateLimitResult> {
  const viaRedis = await checkRateLimitRedis(key, maxAttempts, windowMs);
  if (viaRedis) return viaRedis;
  return checkRateLimitPostgres(key, maxAttempts, windowMs);
}
