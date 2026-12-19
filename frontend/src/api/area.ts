/*
 * PURPOSE:
 * Public area API client.
 *
 * FLOW:
 * Public Area Discovery Flow
 *
 * RESPONSIBILITY:
 * Performs GET /api/areas/:areaSlug HTTP requests, validates response shapes,
 * and provides typed errors.
 */

import { API_BASE_URL } from "./config";
import type { PublicArea } from "../types/area";

export class AreaApiError extends Error {
  constructor(
    message: string,
    public readonly status: number | null,
  ) {
    super(message);
    this.name = "AreaApiError";
  }
}

export async function getArea(
  areaSlug: string,
  signal?: AbortSignal,
): Promise<PublicArea> {
  let response: Response;

  try {
    response = await fetch(
      `${API_BASE_URL}/areas/${encodeURIComponent(areaSlug)}`,
      { signal, cache: "no-cache" },
    );
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }

    throw new AreaApiError(
      "Area request failed",
      null,
    );
  }

  if (!response.ok) {
    throw new AreaApiError(
      response.status === 404
        ? "Area not found"
        : "Area request failed",
      response.status,
    );
  }

  const body: unknown = await response.json();

  if (!isAreaResponse(body)) {
    throw new AreaApiError(
      "Invalid area response",
      response.status,
    );
  }

  return body.data;
}

function isAreaResponse(
  value: unknown,
): value is { data: PublicArea } {
  return (
    typeof value === "object" &&
    value !== null &&
    "data" in value &&
    typeof value.data === "object" &&
    value.data !== null
  );
}