/*
 * PURPOSE:
 * Data access repository for shareable 1-to-1 Project Enquiry Forms.
 *
 * FLOW:
 * Admin & Public Enquiry Form Services -> EnquiryFormRepository -> PostgreSQL (Prisma).
 *
 * RESPONSIBILITY:
 * Encapsulates Prisma CRUD and public slug lookups for EnquiryForm records,
 * returning bounded projections with linked project context and lead submission counts.
 */

import { prisma } from "../lib/prisma.js";

const adminFormSelect = {
  id: true,
  projectId: true,
  slug: true,
  title: true,
  subtitle: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
  project: {
    select: {
      id: true,
      name: true,
      slug: true,
      locationName: true,
      locationSlug: true,
      status: true,
      publishStatus: true,
      area: {
        select: {
          id: true,
          name: true,
          slug: true,
        },
      },
    },
  },
  _count: {
    select: {
      leads: true,
    },
  },
} as const;

export class EnquiryFormRepository {
  findMany() {
    return prisma.enquiryForm.findMany({
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: 200,
      select: adminFormSelect,
    });
  }

  findById(id: string) {
    return prisma.enquiryForm.findUnique({
      where: { id },
      select: adminFormSelect,
    });
  }

  findByProjectId(projectId: string) {
    return prisma.enquiryForm.findUnique({
      where: { projectId },
      select: adminFormSelect,
    });
  }

  slugExists(slug: string, excludeId?: string) {
    return prisma.enquiryForm.findFirst({
      where: {
        slug,
        ...(excludeId ? { NOT: { id: excludeId } } : {}),
      },
      select: { id: true },
    });
  }

  findPublicBySlug(slug: string) {
    return prisma.enquiryForm.findUnique({
      where: { slug },
      select: {
        id: true,
        slug: true,
        title: true,
        subtitle: true,
        isActive: true,
        project: {
          select: {
            id: true,
            name: true,
            slug: true,
            locationName: true,
            locationSlug: true,
            status: true,
            publishStatus: true,
            areaId: true,
            area: {
              select: {
                id: true,
                name: true,
                slug: true,
                publishStatus: true,
              },
            },
            media: {
              where: {
                type: "IMAGE",
                isActive: true,
                context: "PROJECT",
              },
              orderBy: [
                { isPrimary: "desc" },
                { sortOrder: "asc" },
                { createdAt: "asc" },
                { id: "asc" },
              ],
              take: 5,
              select: {
                category: true,
                url: true,
                thumbnailUrl: true,
                altText: true,
                isPrimary: true,
              },
            },
          },
        },
      },
    });
  }

  create(data: {
    projectId: string;
    slug: string;
    title: string;
    subtitle?: string | null;
    isActive?: boolean;
  }) {
    return prisma.enquiryForm.create({
      data,
      select: adminFormSelect,
    });
  }

  update(
    id: string,
    data: {
      slug?: string;
      title?: string;
      subtitle?: string | null;
      isActive?: boolean;
    },
  ) {
    return prisma.enquiryForm.update({
      where: { id },
      data,
      select: adminFormSelect,
    });
  }

  delete(id: string) {
    return prisma.enquiryForm.delete({
      where: { id },
      select: { id: true },
    });
  }
}

export const enquiryFormRepository = new EnquiryFormRepository();
