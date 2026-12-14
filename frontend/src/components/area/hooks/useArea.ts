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
import type { PublicArea } from "../../../types/area";

const areaCache = new Map<string, PublicArea>();

export function invalidateAreaCache(slug?: string) {
  if (slug) {
    areaCache.delete(slug);
  } else {
    areaCache.clear();
  }
}

export function useArea(areaSlug: string | undefined) {
  const [area, setArea] = useState<PublicArea | null>(() =>
    areaSlug ? areaCache.get(areaSlug) ?? null : null,
  );
  const [isLoading, setIsLoading] = useState(() =>
    areaSlug ? !areaCache.has(areaSlug) : false,
  );
  const [loadError, setLoadError] = useState<"not-found" | "error" | null>(null);

  useEffect(() => {
    if (!areaSlug) {
      setIsLoading(false);
      setLoadError("error");
      return;
    }

    if (areaCache.has(areaSlug)) {
      setArea(areaCache.get(areaSlug)!);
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
        areaCache.set(areaSlug, data);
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
