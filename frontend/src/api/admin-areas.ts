/*
 * PURPOSE:
 * Admin area API client.
 *
 * FLOW:
 * Admin Area Management Flow
 *
 * RESPONSIBILITY:
 * Provides CRUD HTTP client functions (getAreas, getArea, createArea, updateArea)
 * targeting the authenticated admin area endpoints.
 */

import { adminRequest } from "./admin-client";
import type {
  AdminAreaInput,
  AdminAreaResponse,
  AdminAreasResponse,
} from "../types/admin-area";

export function getAreas() {
  return adminRequest<AdminAreasResponse>("/admin/areas");
}

export function getArea(id: string) {
  return adminRequest<AdminAreaResponse>(`/admin/areas/${id}`);
}

export function createArea(payload: AdminAreaInput) {
  return adminRequest<AdminAreaResponse>("/admin/areas", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export function updateArea(id: string, payload: Partial<AdminAreaInput>) {
  return adminRequest<AdminAreaResponse>(`/admin/areas/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}
