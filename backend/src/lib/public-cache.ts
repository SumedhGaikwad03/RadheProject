/*
 * PURPOSE:
 * Lightweight in-memory TTL cache with single-flight deduplication for public catalog responses.
 *
 * FLOW:
 * Public Service Layer -> public-cache -> Prisma Repository (on miss only).
 * Admin Write Operations -> clearPublicCache() -> Immediate cache invalidation.
 *
 * RESPONSIBILITY:
 * Eliminates repeated remote PostgreSQL round-trips for hot read-only public endpoints
 * while preventing cache stampedes and stale writes via versioned invalidation.
 */

type CacheEntry<T> = {
  value: T;
  expiresAt: number;
};

const DEFAULT_TTL_MS = 60_000;
const MAX_CACHE_ENTRIES = 500;

const cache = new Map<string, CacheEntry<unknown>>();
const inFlight = new Map<string, Promise<unknown>>();
let cacheVersion = 0;

export async function getOrSetPublicCache<T>(
  key: string,
  loader: () => Promise<T>,
  ttlMs = DEFAULT_TTL_MS,
): Promise<T> {
  const now = Date.now();
  const cached = cache.get(key);

  if (cached) {
    if (cached.expiresAt > now) {
      return cached.value as T;
    }
    cache.delete(key);
  }

  const existingFlight = inFlight.get(key);
  if (existingFlight) {
    return existingFlight as Promise<T>;
  }

  const versionAtStart = cacheVersion;

  const pending = loader()
    .then((value) => {
      // Only cache if no admin invalidation happened while the query was in flight
      if (cacheVersion === versionAtStart) {
        if (cache.size >= MAX_CACHE_ENTRIES) {
          const oldestKey = cache.keys().next().value;
          if (oldestKey !== undefined) {
            cache.delete(oldestKey);
          }
        }
        cache.set(key, {
          value,
          expiresAt: Date.now() + ttlMs,
        });
      }
      return value;
    })
    .finally(() => {
      if (inFlight.get(key) === pending) {
        inFlight.delete(key);
      }
    });

  inFlight.set(key, pending);
  return pending;
}

export function clearPublicCache(prefix?: string): void {
  cacheVersion += 1;

  if (!prefix) {
    cache.clear();
    inFlight.clear();
    return;
  }

  for (const key of cache.keys()) {
    if (key.startsWith(prefix)) {
      cache.delete(key);
    }
  }

  for (const key of inFlight.keys()) {
    if (key.startsWith(prefix)) {
      inFlight.delete(key);
    }
  }
}
