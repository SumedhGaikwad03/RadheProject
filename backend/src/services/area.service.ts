/*
 * PURPOSE:
 * Area domain service layer.
 *
 * FLOW:
 * Public Area Discovery Flow & Admin Area Management Flow
 *
 * RESPONSIBILITY:
 * Encapsulates area business logic: admin CRUD orchestration, unique constraint error mapping (409 Conflict),
 * public area metadata formatting, and project card media resolution.
 */

import { areaRepository } from "../repositories/area.repository.js";
import { clearPublicCache, getOrSetPublicCache } from "../lib/public-cache.js";
import type { PublishStatus } from "../../generated/prisma/enums.js";

type AreaRecord = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  logoUrl: string | null;
  websiteUrl: string | null;
  publishStatus: PublishStatus;
  createdAt: Date;
  updatedAt: Date;
};

export type CreateAreaInput = {
  name: string;
  slug: string;
  description?: string;
  logoUrl?: string;
  websiteUrl?: string;
  publishStatus?: PublishStatus;
};

export type UpdateAreaInput = Partial<CreateAreaInput>;

export class AdminAreaError extends Error {
  constructor(
    public readonly code: "AREA_NOT_FOUND" | "AREA_SLUG_EXISTS",
    public readonly statusCode: 404 | 409,
    message: string,
  ) {
    super(message);
    this.name = "AdminAreaError";
  }
}

function isUniqueConstraintError(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "P2002"
  );
}

function toAdminArea(area: AreaRecord) {
  return {
    id: area.id,
    name: area.name,
    slug: area.slug,
    description: area.description,
    logoUrl: area.logoUrl,
    websiteUrl: area.websiteUrl,
    publishStatus: area.publishStatus,
    createdAt: area.createdAt,
    updatedAt: area.updatedAt,
  };
}

export async function createArea(input: CreateAreaInput) {
  try {
    const area = await areaRepository.create(input);
    clearPublicCache();
    return { data: toAdminArea(area) };
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new AdminAreaError(
        "AREA_SLUG_EXISTS",
        409,
        "Area slug already exists",
      );
    }
    throw error;
  }
}

export async function listAreas() {
  const areas = await areaRepository.findMany();
  return { data: areas.map(toAdminArea) };
}

export async function getAreaById(id: string) {
  const area = await areaRepository.findById(id);

  if (!area) {
    throw new AdminAreaError(
      "AREA_NOT_FOUND",
      404,
      "Area not found",
    );
  }

  return { data: toAdminArea(area) };
}

export async function updateArea(
  id: string,
  input: UpdateAreaInput,
) {
  const existing = await areaRepository.findById(id);

  if (!existing) {
    throw new AdminAreaError(
      "AREA_NOT_FOUND",
      404,
      "Area not found",
    );
  }

  try {
    const area = await areaRepository.update(id, input);
    clearPublicCache();
    return { data: toAdminArea(area) };
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new AdminAreaError(
        "AREA_SLUG_EXISTS",
        409,
        "Area slug already exists",
      );
    }
    throw error;
  }
}

/* -------------------------------------------------------------------------- */
/*                                PUBLIC AREA API                             */
/* -------------------------------------------------------------------------- */

function toPublicMedia(media: {
  id: string;
  type: string;
  category: string;
  url: string;
  thumbnailUrl: string | null;
  altText: string | null;
  sortOrder: number;
  isPrimary: boolean;
}) {
  return {
    id: media.id,
    type: media.type,
    category: media.category,
    url: media.url,
    thumbnailUrl: media.thumbnailUrl,
    altText: media.altText,
    sortOrder: media.sortOrder,
    isPrimary: media.isPrimary,
  };
}

function selectProjectCardMedia(
  media: Array<{
    id: string;
    type: string;
    category: string;
    url: string;
    thumbnailUrl: string | null;
    altText: string | null;
    sortOrder: number;
    isPrimary: boolean;
  }>,
) {
  return (
    media.find((item) => item.category === "CARD") ??
    media.find((item) => item.category === "HERO") ??
    media.find((item) => item.isPrimary) ??
    media[0] ??
    null
  );
}

function selectBannerMedia(
  media: Array<{
    id: string;
    type: string;
    category: string;
    url: string;
    thumbnailUrl: string | null;
    altText: string | null;
    sortOrder: number;
    isPrimary: boolean;
  }>,
) {
  const banner = media.find((item) => item.category === "AREA_BANNER");
  return banner ? toPublicMedia(banner) : null;
}

function selectHeroMedia(
  media: Array<{
    id: string;
    type: string;
    category: string;
    url: string;
    thumbnailUrl: string | null;
    altText: string | null;
    sortOrder: number;
    isPrimary: boolean;
  }>,
) {
  const hero =
    media.find((item) => item.category === "AREA_HERO") ??
    media.find((item) => item.category === "HERO");
  return hero ? toPublicMedia(hero) : null;
}

export class AreaNotFoundError extends Error {
  code = "AREA_NOT_FOUND";
  statusCode = 404;

  constructor() {
    super("Area not found");
    this.name = "AreaNotFoundError";
  }
}

export async function getPublicArea(areaSlug: string) {
  return getOrSetPublicCache(`area:public:${areaSlug}`, async () => {
    const area = await areaRepository.findPublicArea(areaSlug);

    if (!area) {
      throw new AreaNotFoundError();
    }

    const areaMedia = area.media.map(toPublicMedia);
    const bannerMedia = selectBannerMedia(area.media);
    const heroMedia = selectHeroMedia(area.media);

    return {
      data: {
        id: area.id,
        name: area.name,
        slug: area.slug,
        description: area.description,
        logoUrl: area.logoUrl,
        websiteUrl: area.websiteUrl,

        bannerMedia,
        heroMedia,
        media: areaMedia,

        projects: area.projects.map((project) => {
          const cardMedia = selectProjectCardMedia(project.media);
          const formattedMedia = cardMedia ? toPublicMedia(cardMedia) : null;

          return {
            id: project.id,
            name: project.name,
            slug: project.slug,
            location: {
              name: project.locationName,
              slug: project.locationSlug,
            },
            status: project.status,
            featured: project.featured,
            area: {
              id: area.id,
              name: area.name,
              slug: area.slug,
            },
            heroImage: formattedMedia,
            media: formattedMedia,
          };
        }),
      },
    };
  });
}