/*
 * PURPOSE:
 * Media application service layer.
 *
 * FLOW:
 * Media Business Logic Flow
 *
 * RESPONSIBILITY:
 * Encapsulates core business rules and workflows for media management:
 * - Validates hierarchical entity ownership by context (HOME, AREA, PROJECT, CONFIGURATION).
 * - Maps media types to Cloudinary resource types (IMAGE -> image, VIDEO -> video, DOCUMENT -> raw).
 * - Directs uploads to context-specific Cloudinary folders.
 * - Handles Cloudinary upload buffer streaming and database persistence.
 * - Performs asset cleanup rollback on Cloudinary if database write fails.
 * - Provides context, area, project, and configuration listing and metadata updates.
 */

import type {
  MediaCategory,
  MediaContext,
  MediaType,
} from "../../generated/prisma/enums.js";

import {
  deleteUploadedAsset,
  uploadMediaBuffer,
} from "../lib/cloudinary.js";
import { clearPublicCache } from "../lib/public-cache.js";

import { configurationRepository } from "../repositories/configuration.repository.js";
import { areaRepository } from "../repositories/area.repository.js";
import { mediaRepository } from "../repositories/media.repository.js";
import { projectRepository } from "../repositories/project.repository.js";

export type MediaUploadInput = {
  areaId?: string;
  projectId?: string;
  configurationId?: string;

  context: MediaContext;
  slot?: string;

  type: MediaType;
  category: MediaCategory;

  title?: string;
  altText?: string;

  sortOrder?: number;
  isPrimary?: boolean;
};

export type MediaUpdateInput = {
  context?: MediaContext;
  slot?: string | null;

  category?: MediaCategory;
  title?: string | null;
  altText?: string | null;

  sortOrder?: number;
  isPrimary?: boolean;
  isActive?: boolean;
};

export class MediaServiceError extends Error {
  constructor(
    public readonly code:
      | "INVALID_MEDIA_OWNER"
      | "AREA_NOT_FOUND"
      | "PROJECT_NOT_FOUND"
      | "CONFIGURATION_NOT_FOUND"
      | "MEDIA_NOT_FOUND",
    public readonly statusCode: 400 | 404,
    message: string,
  ) {
    super(message);
    this.name = "MediaServiceError";
  }
}

function toMediaResponse(media: {
  id: string;

  areaId: string | null;
  projectId: string | null;
  configurationId: string | null;

  context: MediaContext;
  slot: string | null;

  type: MediaType;
  category: MediaCategory;

  title: string | null;
  url: string;
  thumbnailUrl: string | null;
  altText: string | null;

  sortOrder: number;
  isPrimary: boolean;
  isActive: boolean;

  source: string;
  sourceUrl: string | null;

  createdAt: Date;
  updatedAt: Date;
}) {
  return {
    id: media.id,

    areaId: media.areaId,
    projectId: media.projectId,
    configurationId: media.configurationId,

    context: media.context,
    slot: media.slot,

    type: media.type,
    category: media.category,

    title: media.title,
    url: media.url,
    thumbnailUrl: media.thumbnailUrl,
    altText: media.altText,

    sortOrder: media.sortOrder,
    isPrimary: media.isPrimary,
    isActive: media.isActive,

    source: media.source,
    sourceUrl: media.sourceUrl,

    createdAt: media.createdAt,
    updatedAt: media.updatedAt,
  };
}

// Validates that the entity ownership hierarchy exists in the database according to the context
async function validateOwnership(input: MediaUploadInput) {
  const {
    areaId,
    projectId,
    configurationId,
    context,
  } = input;

  /*
   * HOME
   * Site-level media belongs to the firm itself and has no owner.
   */
  if (context === "HOME") {
    if (
      areaId ||
      projectId ||
      configurationId
    ) {
      throw new MediaServiceError(
        "INVALID_MEDIA_OWNER",
        400,
        "HOME media cannot belong to an area, project, or configuration",
      );
    }

    return;
  }

  /*
   * AREA
   * Area media belongs only to an area.
   */
  if (context === "AREA") {
    if (!areaId) {
      throw new MediaServiceError(
        "INVALID_MEDIA_OWNER",
        400,
        "AREA media requires an area",
      );
    }

    if (projectId || configurationId) {
      throw new MediaServiceError(
        "INVALID_MEDIA_OWNER",
        400,
        "AREA media cannot belong to a project or configuration",
      );
    }

    const area =
      await areaRepository.findById(
        areaId,
      );

    if (!area) {
      throw new MediaServiceError(
        "AREA_NOT_FOUND",
        404,
        "Area not found",
      );
    }

    return;
  }

  /*
   * PROJECT
   * Project media belongs to a project and must identify its area.
   */
  if (context === "PROJECT") {
    if (!areaId || !projectId) {
      throw new MediaServiceError(
        "INVALID_MEDIA_OWNER",
        400,
        "PROJECT media requires an area and project",
      );
    }

    if (configurationId) {
      throw new MediaServiceError(
        "INVALID_MEDIA_OWNER",
        400,
        "PROJECT media cannot belong to a configuration",
      );
    }

    const area =
      await areaRepository.findById(
        areaId,
      );

    if (!area) {
      throw new MediaServiceError(
        "AREA_NOT_FOUND",
        404,
        "Area not found",
      );
    }

    const project =
      await projectRepository.findById(
        projectId,
      );

    if (!project) {
      throw new MediaServiceError(
        "PROJECT_NOT_FOUND",
        404,
        "Project not found",
      );
    }

    if (
      project.areaId !== areaId
    ) {
      throw new MediaServiceError(
        "INVALID_MEDIA_OWNER",
        400,
        "Project does not belong to the specified area",
      );
    }

    return;
  }

  /*
   * CONFIGURATION
   * Configuration media must identify the complete ownership chain:
   * Area -> Project -> Configuration
   */
  if (context === "CONFIGURATION") {
    if (
      !areaId ||
      !projectId ||
      !configurationId
    ) {
      throw new MediaServiceError(
        "INVALID_MEDIA_OWNER",
        400,
        "CONFIGURATION media requires an area, project, and configuration",
      );
    }

    const area =
      await areaRepository.findById(
        areaId,
      );

    if (!area) {
      throw new MediaServiceError(
        "AREA_NOT_FOUND",
        404,
        "Area not found",
      );
    }

    const project =
      await projectRepository.findById(
        projectId,
      );

    if (!project) {
      throw new MediaServiceError(
        "PROJECT_NOT_FOUND",
        404,
        "Project not found",
      );
    }

    if (
      project.areaId !== areaId
    ) {
      throw new MediaServiceError(
        "INVALID_MEDIA_OWNER",
        400,
        "Project does not belong to the specified area",
      );
    }

    const configuration =
      await configurationRepository.findById(
        configurationId,
      );

    if (!configuration) {
      throw new MediaServiceError(
        "CONFIGURATION_NOT_FOUND",
        404,
        "Configuration not found",
      );
    }

    if (
      configuration.projectId !== projectId
    ) {
      throw new MediaServiceError(
        "INVALID_MEDIA_OWNER",
        400,
        "Configuration does not belong to the specified project",
      );
    }

    return;
  }

  throw new MediaServiceError(
    "INVALID_MEDIA_OWNER",
    400,
    "Invalid media context",
  );
}

// Maps MediaType to Cloudinary resource_type
function resourceType(
  type: MediaType,
): "image" | "video" | "raw" {
  if (type === "IMAGE") {
    return "image";
  }

  if (type === "VIDEO") {
    return "video";
  }

  return "raw";
}

// Determines the destination Cloudinary folder path partitioned by context and owner
function getCloudinaryFolder(
  input: MediaUploadInput,
) {
  if (input.context === "HOME") {
    return "radhe/home";
  }

  if (input.context === "AREA") {
    return `radhe/areas/${input.areaId}`;
  }

  if (input.context === "PROJECT") {
    return `radhe/projects/${input.projectId}`;
  }

  if (input.context === "CONFIGURATION") {
    return `radhe/configurations/${input.configurationId}`;
  }

  return "radhe/home";
}

export async function uploadMedia(
  file: Express.Multer.File,
  input: MediaUploadInput,
) {
  await validateOwnership(input);

  const cloudinaryResourceType =
    resourceType(input.type);

  const folder =
    getCloudinaryFolder(input);

  const uploaded =
    await uploadMediaBuffer(
      file.buffer,
      folder,
      cloudinaryResourceType,
    );

  try {
    const media =
      await mediaRepository.create({
        areaId: input.areaId,
        projectId: input.projectId,
        configurationId:
          input.configurationId,

        context: input.context,
        slot: input.slot,

        type: input.type,
        category: input.category,

        title: input.title,
        url: uploaded.secure_url,
        altText: input.altText,

        sortOrder: input.sortOrder,
        isPrimary: input.isPrimary,

        source: "MANUAL",
      });
    clearPublicCache();

    return {
      data: toMediaResponse(media),
    };
  } catch (error) {
    /*
     * Upload Rollback:
     * If Cloudinary upload succeeds but database persistence fails, delete the uploaded CDN asset
     * to avoid orphaned files and storage leakage.
     */
    try {
      await deleteUploadedAsset(
        uploaded.public_id,
        cloudinaryResourceType,
      );
    } catch {
      console.warn(
        "Failed to clean up Cloudinary media after database failure",
      );
    }

    throw error;
  }
}

export type CreateMediaFromUrlInput = {
  areaId?: string;
  projectId?: string;
  configurationId?: string;

  context: MediaContext;
  slot?: string;

  type: MediaType;
  category: MediaCategory;

  title?: string;
  url: string;
  altText?: string;

  sortOrder?: number;
  isPrimary?: boolean;
};

export async function createMediaFromUrl(input: CreateMediaFromUrlInput) {
  await validateOwnership({
    areaId: input.areaId,
    projectId: input.projectId,
    configurationId: input.configurationId,
    context: input.context,
    slot: input.slot,
    type: input.type,
    category: input.category,
    title: input.title,
    altText: input.altText,
    sortOrder: input.sortOrder,
    isPrimary: input.isPrimary,
  });

  const media = await mediaRepository.create({
    areaId: input.areaId,
    projectId: input.projectId,
    configurationId: input.configurationId,

    context: input.context,
    slot: input.slot,

    type: input.type,
    category: input.category,

    title: input.title,
    url: input.url.trim(),
    altText: input.altText,

    sortOrder: input.sortOrder,
    isPrimary: input.isPrimary,

    source: "MANUAL",
    sourceUrl: input.url.trim(),
  });
  clearPublicCache();

  return {
    data: toMediaResponse(media),
  };
}

export async function listAreaMedia(
  areaId: string,
) {
  if (
    !(await areaRepository.findById(
      areaId,
    ))
  ) {
    throw new MediaServiceError(
      "AREA_NOT_FOUND",
      404,
      "Area not found",
    );
  }

  const media =
    await mediaRepository.findByAreaId(
      areaId,
    );

  return {
    data: media.map(toMediaResponse),
  };
}

export async function listProjectMedia(
  projectId: string,
) {
  if (
    !(await projectRepository.findById(
      projectId,
    ))
  ) {
    throw new MediaServiceError(
      "PROJECT_NOT_FOUND",
      404,
      "Project not found",
    );
  }

  const media =
    await mediaRepository.findByProjectId(
      projectId,
    );

  return {
    data: media.map(toMediaResponse),
  };
}

export async function listConfigurationMedia(
  configurationId: string,
) {
  if (
    !(await configurationRepository.findById(
      configurationId,
    ))
  ) {
    throw new MediaServiceError(
      "CONFIGURATION_NOT_FOUND",
      404,
      "Configuration not found",
    );
  }

  const media =
    await mediaRepository.findByConfigurationId(
      configurationId,
    );

  return {
    data: media.map(toMediaResponse),
  };
}

export async function listContextMedia(
  context: MediaContext,
  slot?: string,
) {
  const media =
    await mediaRepository.findByContext(
      context,
      slot,
    );

  return {
    data: media.map(toMediaResponse),
  };
}

export async function getMediaById(
  id: string,
) {
  const media =
    await mediaRepository.findById(id);

  if (!media) {
    throw new MediaServiceError(
      "MEDIA_NOT_FOUND",
      404,
      "Media not found",
    );
  }

  return {
    data: toMediaResponse(media),
  };
}

export async function updateMedia(
  id: string,
  input: MediaUpdateInput,
) {
  const existing =
    await mediaRepository.findById(id);

  if (!existing) {
    throw new MediaServiceError(
      "MEDIA_NOT_FOUND",
      404,
      "Media not found",
    );
  }

  // Reuse upload ownership rules with the persisted relationships so metadata edits cannot
  // leave a media record inconsistent with its context. Owner IDs are intentionally not
  // accepted in MediaUpdateInput; the existing record remains the authority for ownership.
  await validateOwnership({
    areaId: existing.areaId ?? undefined,
    projectId: existing.projectId ?? undefined,
    configurationId: existing.configurationId ?? undefined,
    context: input.context ?? existing.context,
    slot: input.slot === null ? undefined : input.slot ?? existing.slot ?? undefined,
    type: existing.type,
    category: input.category ?? existing.category,
    title: input.title === null ? undefined : input.title ?? existing.title ?? undefined,
    altText: input.altText === null ? undefined : input.altText ?? existing.altText ?? undefined,
    sortOrder: input.sortOrder ?? existing.sortOrder,
    isPrimary: input.isPrimary ?? existing.isPrimary,
  });

  const media =
    await mediaRepository.update(
      id,
      input,
    );
  clearPublicCache();

  return {
    data: toMediaResponse(media),
  };
}

function extractCloudinaryPublicId(url: string): string | null {
  try {
    if (!url || !url.includes("res.cloudinary.com")) return null;
    const uploadIndex = url.indexOf("/upload/");
    if (uploadIndex === -1) return null;
    let path = url.substring(uploadIndex + 8);
    path = path.replace(/^v\d+\//, "");
    const dotIndex = path.lastIndexOf(".");
    if (dotIndex !== -1) {
      path = path.substring(0, dotIndex);
    }
    return path || null;
  } catch {
    return null;
  }
}

export async function deleteMedia(id: string) {
  const existing = await mediaRepository.findById(id);

  if (!existing) {
    throw new MediaServiceError(
      "MEDIA_NOT_FOUND",
      404,
      "Media not found",
    );
  }

  const deleted = await mediaRepository.delete(id);
  clearPublicCache();

  if (deleted.url) {
    const publicId = extractCloudinaryPublicId(deleted.url);
    if (publicId) {
      const cType = resourceType(deleted.type);
      try {
        await deleteUploadedAsset(publicId, cType);
      } catch (cloudErr) {
        console.warn(
          `[MediaService] Cloudinary asset cleanup skipped or failed for media ${id} (${publicId}):`,
          cloudErr,
        );
      }
    }
  }

  return {
    data: toMediaResponse(deleted),
  };
}
