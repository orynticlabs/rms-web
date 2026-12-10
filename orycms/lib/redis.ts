import Redis from "ioredis";

// Server-only. Local Redis (REDIS_URL, default redis://127.0.0.1:6379 — see `brew services start
// redis`), used for two things that don't belong in Postgres:
//   1. Rate limiting (orycms/lib/rate-limit.ts) — ephemeral counters with a TTL are what Redis
//      is for; the old implementation used a Postgres table (catalog_rate_limits on Neon) for
//      this, which worked but meant every login/verify attempt wrote a row to the shared
//      identity database for data nobody needs after 15 minutes.
//   2. Caching (orycms/lib/cache.ts) — short-TTL caching of read-heavy, public data like the
//      storefront menu (app/menu/[tenantId]), invalidated on write.
//
// Every caller must treat Redis as optional and fail open to "go to Postgres" / "skip the
// cache" if it's unreachable — this app must keep working if Redis is down, same spirit as
// orycms/lib/rate-limit.ts's existing fail-open behavior.

let client: Redis | null = null;
let triedConnect = false;

export function getRedis(): Redis | null {
  const url = process.env.REDIS_URL;
  if (!url) return null;

  if (!client && !triedConnect) {
    triedConnect = true;
    client = new Redis(url, {
      maxRetriesPerRequest: 1,
      retryStrategy: () => null, // don't keep retrying forever if Redis is down; callers fail open
      lazyConnect: false,
    });
    client.on("error", (err) => console.error("Redis error:", err.message));
  }
  return client;
}
