/*
 * PURPOSE:
 * Custom React hook for fetching and managing public site data with stale-while-revalidate caching.
 *
 * FLOW:
 * Module Prefetch / Homepage Content Flow -> useSite -> GET /api/site
 *
 * RESPONSIBILITY:
 * Encapsulates asynchronous fetching, single-flight request deduplication, in-memory & sessionStorage
 * caching (60s TTL matching backend cache headers), and clean loading/error state management.
 */

import { useEffect, useState } from "react";
import {
  PUBLIC_CACHE_INVALIDATED_EVENT,
  invalidatePublicCatalogCaches,
  isPublicCacheStale,
} from "../../../api/public-cache";
import { SiteApiError, getSite } from "../../../api/site";
import type { Site } from "../../../types/site";

const SITE_STORAGE_KEY = "radhe.site.cache.v2";
const SITE_CACHE_TTL_MS = 60_000;

let cachedSite: Site | null = null;
let cachedSiteAt = 0;
let cachedSiteExpiresAt = 0;
let hasValidatedInSession = false;
let inFlightPromise: Promise<Site> | null = null;

function readStoredSite(): { data: Site; cachedAt: number } | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(SITE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      data?: Site;
      cachedAt?: number;
      expiresAt?: number;
    };
    if (
      parsed &&
      parsed.data &&
      typeof parsed.cachedAt === "number" &&
      typeof parsed.expiresAt === "number" &&
      parsed.expiresAt > Date.now() &&
      !isPublicCacheStale(parsed.cachedAt)
    ) {
      return { data: parsed.data, cachedAt: parsed.cachedAt };
    }
    window.sessionStorage.removeItem(SITE_STORAGE_KEY);
  } catch {
    // Ignore storage access errors
  }
  return null;
}

function writeStoredSite(data: Site) {
  const now = Date.now();
  const expiresAt = now + SITE_CACHE_TTL_MS;
  cachedSite = data;
  cachedSiteAt = now;
  cachedSiteExpiresAt = expiresAt;
  hasValidatedInSession = true;
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(
      SITE_STORAGE_KEY,
      JSON.stringify({ data, cachedAt: now, expiresAt }),
    );
  } catch {
    // Ignore quota or storage restriction errors
  }
}

function clearLocalSiteCache() {
  cachedSite = null;
  cachedSiteAt = 0;
  cachedSiteExpiresAt = 0;
  hasValidatedInSession = false;
  inFlightPromise = null;
  if (typeof window !== "undefined") {
    try {
      window.sessionStorage.removeItem(SITE_STORAGE_KEY);
      window.sessionStorage.removeItem("radhe.site.cache.v1");
    } catch {
      // Ignore storage access errors
    }
  }
}

function loadSiteShared(signal?: AbortSignal): Promise<Site> {
  if (inFlightPromise) {
    return inFlightPromise;
  }
  const promise = getSite(signal)
    .then((data) => {
      writeStoredSite(data);
      return data;
    })
    .finally(() => {
      inFlightPromise = null;
    });
  inFlightPromise = promise;
  return promise;
}

if (typeof window !== "undefined") {
  window.addEventListener(PUBLIC_CACHE_INVALIDATED_EVENT, clearLocalSiteCache);

  // Kick off /api/site early on public page loads so freshly published changes appear without delay
  if (!window.location.pathname.startsWith("/admin")) {
    const stored = readStoredSite();
    if (stored) {
      cachedSite = stored.data;
      cachedSiteAt = stored.cachedAt;
      cachedSiteExpiresAt = stored.cachedAt + SITE_CACHE_TTL_MS;
    }
    void loadSiteShared().catch(() => undefined);
  }
}

export function invalidateSiteCache() {
  clearLocalSiteCache();
  invalidatePublicCatalogCaches();
}

export function useSite() {
  const [site, setSite] = useState<Site | null>(() => {
    if (
      cachedSite &&
      cachedSiteExpiresAt > Date.now() &&
      !isPublicCacheStale(cachedSiteAt)
    ) {
      return cachedSite;
    }
    const stored = readStoredSite();
    if (stored) {
      cachedSite = stored.data;
      cachedSiteAt = stored.cachedAt;
      cachedSiteExpiresAt = stored.cachedAt + SITE_CACHE_TTL_MS;
      return stored.data;
    }
    return null;
  });
  const [isLoading, setIsLoading] = useState(() => !site);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    let active = true;
    const isFreshInSession = Boolean(
      hasValidatedInSession &&
        cachedSite &&
        cachedSiteExpiresAt > Date.now() &&
        !isPublicCacheStale(cachedSiteAt),
    );
    if (isFreshInSession && cachedSite) {
      setSite(cachedSite);
      setIsLoading(false);
      return () => {
        active = false;
      };
    }

    const controller = new AbortController();
    setIsLoading((prev) => (site ? prev : true));
    setHasError(false);

    loadSiteShared(controller.signal)
      .then((data) => {
        if (!active) return;
        setSite(data);
      })
      .catch((error: unknown) => {
        if (!active) return;
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        if (error instanceof SiteApiError || !site) {
          setHasError(true);
        }
      })
      .finally(() => {
        if (active && !controller.signal.aborted) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  return { site, isLoading, hasError };
}
