/*
 * PURPOSE:
 * Public project API client.
 *
 * FLOW:
 * Public Project Discovery Flow
 *
 * RESPONSIBILITY:
 * Performs GET /api/areas/:areaSlug/:locationSlug/:projectSlug HTTP requests,
 * validates response shapes, and provides typed errors.
 */

import { API_BASE_URL } from "./config";
import type { Project } from "../types/project";

export class ProjectApiError extends Error {
  constructor(
    message: string,
    public readonly status: number | null,
  ) {
    super(message);
    this.name = "ProjectApiError";
  }
}

export async function getProject(
  areaSlug: string,
  locationSlug: string,
  projectSlug: string,
  signal?: AbortSignal,
): Promise<Project> {
  const path = [
    areaSlug,
    locationSlug,
    projectSlug,
  ]
    .map(encodeURIComponent)
    .join("/");

  let response: Response;

  try {
    response = await fetch(
      `${API_BASE_URL}/areas/${path}`,
      { signal, cache: "no-cache" },
    );
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }

    throw new ProjectApiError(
      "Project request failed",
      null,
    );
  }

  if (!response.ok) {
    throw new ProjectApiError(
      response.status === 404
        ? "Project not found"
        : "Project request failed",
      response.status,
    );
  }

  const body: unknown = await response.json();

  if (!isProjectResponse(body)) {
    throw new ProjectApiError(
      "Invalid project response",
      response.status,
    );
  }

  return body.data;
}

function isProjectResponse(
  value: unknown,
): value is { data: Project } {
  return (
    typeof value === "object" &&
    value !== null &&
    "data" in value &&
    typeof value.data === "object" &&
    value.data !== null
  );
}