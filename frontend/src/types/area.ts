/*
 * PURPOSE:
 * Public area domain type definitions.
 *
 * FLOW:
 * Public Area Discovery Flow
 *
 * RESPONSIBILITY:
 * Defines TypeScript types for Area profile, area ProjectCard, and PublicArea aggregate.
 */

import type { Media } from "./project";

export type Area = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  logoUrl: string | null;
  websiteUrl: string | null;
};

export type AreaProjectCard = {
  id: string;
  name: string;
  slug: string;
  location: {
    name: string;
    slug: string;
  };
  status:
    | "UPCOMING"
    | "ONGOING"
    | "READY_TO_MOVE"
    | "COMPLETED"
    | "SOLD_OUT";
  featured: boolean;
  area: {
    id: string;
    name: string;
    slug: string;
  };
  heroImage: Media | null;
  media: Media | null;
};

export type PublicArea = Area & {
  bannerMedia: Media | null;
  heroMedia: Media | null;
  media: Media[];
  projects: AreaProjectCard[];
};