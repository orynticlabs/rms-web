import { getRedis } from "./redis";

// Short-TTL read cache for public, read-heavy data — currently just the storefront menu
// (app/menu/[tenantId]). Every function here fails open: a Redis miss/error always falls back
// to "go read Postgres", never to stale or wrong data, and never to an error the caller has to
// handle — callers just treat a cache miss as `null`.

export async function cacheGet<T>(key: string): Promise<T | null> {
  const redis = getRedis();
  if (!redis) return null;
  try {
    const raw = await redis.get(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch (err) {
    console.error(`Cache get failed for "${key}":`, err);
    return null;
  }
}

export async function cacheSet(key: string, value: unknown, ttlSeconds: number): Promise<void> {
  const redis = getRedis();
  if (!redis) return;
  try {
    await redis.set(key, JSON.stringify(value), "EX", ttlSeconds);
  } catch (err) {
    console.error(`Cache set failed for "${key}":`, err);
  }
}

/** Call on every write that could change what a cached key holds — e.g. saving a menu item
 * invalidates the public menu cache for that tenant. A cache that's never invalidated on write
 * is a bug waiting to show a customer a stale menu. */
export async function cacheDel(...keys: string[]): Promise<void> {
  const redis = getRedis();
  if (!redis || keys.length === 0) return;
  try {
    await redis.del(...keys);
  } catch (err) {
    console.error(`Cache invalidation failed for [${keys.join(", ")}]:`, err);
  }
}

export const publicMenuCacheKey = (tenantId: string) => `menu:public:${tenantId}`;
/** Theme + business details for the public menu (orycms/lib/menu-brand.ts). */
export const menuBrandCacheKey = (tenantId: string) => `menu:brand:${tenantId}`;
