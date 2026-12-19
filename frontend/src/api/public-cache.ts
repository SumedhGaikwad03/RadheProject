/*
 * PURPOSE:
 * Coordinates client-side public catalog cache invalidation across in-memory hooks,
 * sessionStorage, and cross-tab admin sessions.
 *
 * FLOW:
 * Admin write mutation -> invalidatePublicCatalogCaches -> storage marker + custom event -> public hooks.
 *
 * RESPONSIBILITY:
 * Prevents newly published Areas, Projects, Media, or Site settings from remaining hidden
 * behind local or cross-tab client caches after admin updates.
 */

const PUBLIC_CACHE_INVALIDATED_KEY = "radhe.public.invalidatedAt";
export const PUBLIC_CACHE_INVALIDATED_EVENT = "radhe.public-cache-invalidated";

export function getPublicCacheInvalidatedAt(): number {
  if (typeof window === "undefined") return 0;
  try {
    const raw = window.localStorage.getItem(PUBLIC_CACHE_INVALIDATED_KEY);
    if (!raw) return 0;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

export function isPublicCacheStale(cachedAt: number): boolean {
  if (!Number.isFinite(cachedAt) || cachedAt <= 0) return true;
  return cachedAt < getPublicCacheInvalidatedAt();
}

export function invalidatePublicCatalogCaches(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      PUBLIC_CACHE_INVALIDATED_KEY,
      String(Date.now()),
    );
  } catch {
    // Ignore storage quota or restriction errors
  }

  window.dispatchEvent(new Event(PUBLIC_CACHE_INVALIDATED_EVENT));
}
