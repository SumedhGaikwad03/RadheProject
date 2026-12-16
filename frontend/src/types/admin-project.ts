/*
 * PURPOSE:
 * Admin project domain type definitions.
 *
 * FLOW:
 * Admin Project Management Flow
 *
 * RESPONSIBILITY:
 * Defines TypeScript types for AdminProject entity, input payload, and API responses.
 */

import type { PublishStatus } from "./admin-area";

export type ProjectStatus =
  | "UPCOMING"
  | "ONGOING"
  | "READY_TO_MOVE"
  | "COMPLETED"
  | "SOLD_OUT";

export type ProjectAmenity = {
  id: string;
  name: string;
  sortOrder: number;
};

export type ProjectHighlight = {
  id: string;
  text: string;
  sortOrder: number;
};

export type AdminProject = {
  id: string;
  areaId: string;
  area: { id: string; name: string; slug: string; publishStatus?: PublishStatus };
  name: string;
  slug: string;
  description: string | null;
  locationName: string;
  locationSlug: string;
  address: string;
  mapsUrl: string | null;
  status: ProjectStatus;
  featured: boolean;
  publishStatus: PublishStatus;
  amenities?: ProjectAmenity[];
  highlights?: ProjectHighlight[];
  enquiryForm?: {
    id: string;
    slug: string;
    title: string;
    subtitle: string | null;
    isActive: boolean;
  } | null;
  createdAt: string;
  updatedAt: string;
};

export type AdminProjectInput = {
  areaId: string;
  name: string;
  slug: string;
  description?: string;
  locationName: string;
  locationSlug: string;
  address: string;
  mapsUrl?: string;
  status: ProjectStatus;
  featured?: boolean;
  publishStatus?: PublishStatus;
};

export type AdminProjectResponse = { data: AdminProject };
export type AdminProjectsResponse = { data: AdminProject[] };
