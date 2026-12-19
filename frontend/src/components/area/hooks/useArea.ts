/*
 * PURPOSE:
 * Public area data-fetching hook.
 *
 * FLOW:
 * Public Area Discovery Flow
 *
 * RESPONSIBILITY:
 * Encapsulates the asynchronous lifecycle (AbortController, loading, 404 vs error state)
 * for fetching a public area and its published projects by slug.
 */

import { useEffect, useState } from "react";
import { AreaApiError, getArea } from "../../../api/area";
import {
  PUBLIC_CACHE_INVALIDATED_EVENT,
  invalidatePublicCatalogCaches,
  isPublicCacheStale,
} from "../../../api/public-cache";
import type { PublicArea } from "../../../types/area";

const areaCache = new Map<string, { data: PublicArea; cachedAt: number }>();

function clearLocalAreaCache(slug?: string) {
  if (slug) {
    areaCache.delete(slug);
  } else {
    areaCache.clear();
  }
}

if (typeof window !== "undefined") {
  window.addEventListener(PUBLIC_CACHE_INVALIDATED_EVENT, () => {
    clearLocalAreaCache();
  });
}

export function invalidateAreaCache(slug?: string) {
  clearLocalAreaCache(slug);
  invalidatePublicCatalogCaches();
}

function getFreshCachedArea(slug: string | undefined): PublicArea | null {
  if (!slug) return null;
  const entry = areaCache.get(slug);
  if (!entry) return null;
  if (isPublicCacheStale(entry.cachedAt)) {
    areaCache.delete(slug);
    return null;
  }
  return entry.data;
}

export function useArea(areaSlug: string | undefined) {
  const [area, setArea] = useState<PublicArea | null>(() =>
    getFreshCachedArea(areaSlug),
  );
  const [isLoading, setIsLoading] = useState(() =>
    areaSlug ? getFreshCachedArea(areaSlug) === null : false,
  );
  const [loadError, setLoadError] = useState<"not-found" | "error" | null>(null);

  useEffect(() => {
    if (!areaSlug) {
      setIsLoading(false);
      setLoadError("error");
      return;
    }

    const cached = getFreshCachedArea(areaSlug);
    if (cached) {
      setArea(cached);
      setIsLoading(false);
      setLoadError(null);
      return;
    }

    const controller = new AbortController();
    setIsLoading(true);
    setLoadError(null);
    setArea(null);

    getArea(areaSlug, controller.signal)
      .then((data) => {
        areaCache.set(areaSlug, { data, cachedAt: Date.now() });
        setArea(data);
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }

        if (error instanceof AreaApiError && error.status === 404) {
          setLoadError("not-found");
        } else {
          setLoadError("error");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      });

    return () => controller.abort();
  }, [areaSlug]);

  return { area, isLoading, loadError };
}
