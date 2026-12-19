/*
 * PURPOSE:
 * Public project data-fetching hook.
 *
 * FLOW:
 * Public Project Discovery Flow
 *
 * RESPONSIBILITY:
 * Encapsulates the asynchronous lifecycle (AbortController, loading state, 404 vs error mapping)
 * for fetching a public project, its configurations, and media by area, location, and project slugs.
 */

import { useEffect, useState } from "react";
import { getProject, ProjectApiError } from "../../../api/project";
import {
  PUBLIC_CACHE_INVALIDATED_EVENT,
  invalidatePublicCatalogCaches,
  isPublicCacheStale,
} from "../../../api/public-cache";
import type { Project } from "../../../types/project";

const projectCache = new Map<string, { data: Project; cachedAt: number }>();

function clearLocalProjectCache(cacheKey?: string) {
  if (cacheKey) {
    projectCache.delete(cacheKey);
  } else {
    projectCache.clear();
  }
}

if (typeof window !== "undefined") {
  window.addEventListener(PUBLIC_CACHE_INVALIDATED_EVENT, () => {
    clearLocalProjectCache();
  });
}

export function invalidateProjectCache(cacheKey?: string) {
  clearLocalProjectCache(cacheKey);
  invalidatePublicCatalogCaches();
}

function getFreshCachedProject(cacheKey: string | null): Project | null {
  if (!cacheKey) return null;
  const entry = projectCache.get(cacheKey);
  if (!entry) return null;
  if (isPublicCacheStale(entry.cachedAt)) {
    projectCache.delete(cacheKey);
    return null;
  }
  return entry.data;
}

/**
 * Safely parses and validates server-provided initial project data from <script id="__INITIAL_DATA__">.
 * Ensures the payload matches the expected project cacheKey, prevents reuse of stale data,
 * and removes the DOM attribute after consumption.
 */
function getInitialProjectData(targetCacheKey: string): Project | null {
  if (typeof document === "undefined") {
    return null;
  }

  const scriptEl = document.getElementById("__INITIAL_DATA__");
  if (!scriptEl || !scriptEl.textContent) {
    return null;
  }

  try {
    const raw = JSON.parse(scriptEl.textContent);
    // Remove element id once read so it is consumed only once during initial bootstrap
    scriptEl.removeAttribute("id");

    if (
      typeof raw === "object" &&
      raw !== null &&
      "type" in raw &&
      raw.type === "PROJECT" &&
      "key" in raw &&
      raw.key === targetCacheKey &&
      "data" in raw &&
      typeof raw.data === "object" &&
      raw.data !== null &&
      "id" in raw.data &&
      "name" in raw.data &&
      "slug" in raw.data &&
      "area" in raw.data &&
      "location" in raw.data
    ) {
      return raw.data as Project;
    }
  } catch {
    // Malformed JSON: safely ignore and fall back to API
  }

  return null;
}

export function useProject(
  areaSlug: string | undefined,
  locationSlug: string | undefined,
  projectSlug: string | undefined,
) {
  const cacheKey =
    areaSlug && locationSlug && projectSlug
      ? `${areaSlug}/${locationSlug}/${projectSlug}`
      : null;

  // Hydrate cache synchronously from initial data bootstrap on first load if matching
  if (cacheKey && getFreshCachedProject(cacheKey) === null) {
    const initialData = getInitialProjectData(cacheKey);
    if (initialData) {
      projectCache.set(cacheKey, { data: initialData, cachedAt: Date.now() });
    }
  }

  const [project, setProject] = useState<Project | null>(() =>
    getFreshCachedProject(cacheKey),
  );
  const [isLoading, setIsLoading] = useState(() =>
    cacheKey ? getFreshCachedProject(cacheKey) === null : false,
  );
  const [loadError, setLoadError] = useState<"not-found" | "error" | null>(
    null,
  );

  useEffect(() => {
    if (!areaSlug || !locationSlug || !projectSlug || !cacheKey) {
      setIsLoading(false);
      setLoadError("error");
      return;
    }

    const cached = getFreshCachedProject(cacheKey);
    if (cached) {
      setProject(cached);
      setIsLoading(false);
      setLoadError(null);
      return;
    }

    const controller = new AbortController();
    setIsLoading(true);
    setLoadError(null);
    setProject(null);

    getProject(
      areaSlug,
      locationSlug,
      projectSlug,
      controller.signal,
    )
      .then((data) => {
        projectCache.set(cacheKey, { data, cachedAt: Date.now() });
        setProject(data);
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }

        if (error instanceof ProjectApiError && error.status === 404) {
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
  }, [areaSlug, locationSlug, projectSlug, cacheKey]);

  return { project, isLoading, loadError };
}
