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
import { SiteApiError, getSite } from "../../../api/site";
import type { Site } from "../../../types/site";

const SITE_STORAGE_KEY = "radhe.site.cache.v1";
const SITE_CACHE_TTL_MS = 60_000;

let cachedSite: Site | null = null;
let cachedSiteExpiresAt = 0;
let inFlightPromise: Promise<Site> | null = null;

function readStoredSite(): Site | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(SITE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { data?: Site; expiresAt?: number };
    if (
      parsed &&
      parsed.data &&
      typeof parsed.expiresAt === "number" &&
      parsed.expiresAt > Date.now()
    ) {
      return parsed.data;
    }
    window.sessionStorage.removeItem(SITE_STORAGE_KEY);
  } catch {
    // Ignore storage access errors
  }
  return null;
}

function writeStoredSite(data: Site) {
  const expiresAt = Date.now() + SITE_CACHE_TTL_MS;
  cachedSite = data;
  cachedSiteExpiresAt = expiresAt;
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(
      SITE_STORAGE_KEY,
      JSON.stringify({ data, expiresAt }),
    );
  } catch {
    // Ignore quota or storage restriction errors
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

// Kick off /api/site early on public page loads so network I/O runs alongside React mount
if (
  typeof window !== "undefined" &&
  !window.location.pathname.startsWith("/admin")
) {
  const stored = readStoredSite();
  if (stored) {
    cachedSite = stored;
    cachedSiteExpiresAt = Date.now() + SITE_CACHE_TTL_MS;
  } else {
    void loadSiteShared().catch(() => undefined);
  }
}

export function invalidateSiteCache() {
  cachedSite = null;
  cachedSiteExpiresAt = 0;
  if (typeof window !== "undefined") {
    try {
      window.sessionStorage.removeItem(SITE_STORAGE_KEY);
    } catch {
      // Ignore storage access errors
    }
  }
}

export function useSite() {
  const [site, setSite] = useState<Site | null>(() => {
    if (cachedSite && cachedSiteExpiresAt > Date.now()) {
      return cachedSite;
    }
    const stored = readStoredSite();
    if (stored) {
      cachedSite = stored;
      cachedSiteExpiresAt = Date.now() + SITE_CACHE_TTL_MS;
      return stored;
    }
    return null;
  });
  const [isLoading, setIsLoading] = useState(() => !site);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    let active = true;
    const isFresh = Boolean(cachedSite && cachedSiteExpiresAt > Date.now());
    if (isFresh && cachedSite) {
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
