/*
 * PURPOSE:
 * Area data access repository.
 *
 * FLOW:
 * Public Area Discovery Flow & Admin Area Management Flow
 *
 * RESPONSIBILITY:
 * Executes Prisma queries for creating, updating, listing, and fetching areas.
 * Enforces strict publication filtering on public queries (area and projects must be PUBLISHED).
 */

import { prisma } from "../lib/prisma.js";
import type { PublishStatus } from "../../generated/prisma/enums.js";

export class AreaRepository {
  create(data: {
    name: string;
    slug: string;
    description?: string;
    logoUrl?: string;
    websiteUrl?: string;
    publishStatus?: PublishStatus;
  }) {
    return prisma.area.create({ data });
  }

  findMany() {
    return prisma.area.findMany({
      orderBy: [{ name: "asc" }, { id: "asc" }],
      // Bounded administrative area limit: Returns up to 100 areas to prevent unbounded database reads
      take: 100,
    });
  }

  findById(id: string) {
    return prisma.area.findUnique({
      where: { id },
    });
  }

  update(
    id: string,
    data: {
      name?: string;
      slug?: string;
      description?: string | null;
      logoUrl?: string | null;
      websiteUrl?: string | null;
      publishStatus?: PublishStatus;
    },
  ) {
    return prisma.area.update({
      where: { id },
      data,
    });
  }

  findPublicArea(areaSlug: string) {
    return prisma.area.findFirst({
      where: {
        slug: areaSlug,
        publishStatus: "PUBLISHED",
      },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        logoUrl: true,
        websiteUrl: true,

        media: {
          where: {
            isActive: true,
            context: "AREA",
          },
          orderBy: [
            { sortOrder: "asc" },
            { createdAt: "asc" },
            { id: "asc" },
          ],
          // Bounded area media limit: Caps active area media items
          take: 50,
          select: {
            id: true,
            type: true,
            category: true,
            url: true,
            thumbnailUrl: true,
            altText: true,
            sortOrder: true,
            isPrimary: true,
          },
        },

        projects: {
          where: {
            publishStatus: "PUBLISHED",
          },
          orderBy: [{ name: "asc" }, { id: "asc" }],
          // Bounded area portfolio limit: Caps public projects per area
          take: 50,
          select: {
            id: true,
            name: true,
            slug: true,
            locationName: true,
            locationSlug: true,
            status: true,
            featured: true,

            media: {
              where: {
                type: "IMAGE",
                isActive: true,
                context: "PROJECT",
                OR: [
                  { category: "CARD" },
                  { category: "HERO" },
                  { isPrimary: true },
                ],
              },
              orderBy: [
                { isPrimary: "desc" },
                { sortOrder: "asc" },
                { id: "asc" },
              ],
              take: 3,
              select: {
                id: true,
                type: true,
                category: true,
                url: true,
                thumbnailUrl: true,
                altText: true,
                sortOrder: true,
                isPrimary: true,
              },
            },
          },
        },
      },
    });
  }
}

export const areaRepository = new AreaRepository();
