/*
 * PURPOSE:
 * Area request input validation middleware.
 *
 * FLOW:
 * Public Area Discovery Flow & Admin Area Management Flow
 *
 * RESPONSIBILITY:
 * Validates route parameters, create payloads, update payloads, and publishStatus enum values
 * for both public and admin area operations.
 */

import type { NextFunction, Request, Response } from "express";

export type AdminCreateAreaBody = {
  name?: unknown;
  slug?: unknown;
  description?: unknown;
  logoUrl?: unknown;
  websiteUrl?: unknown;
  publishStatus?: unknown;
};

export type AdminUpdateAreaBody = AdminCreateAreaBody;

const publishStatuses = new Set(["DRAFT", "PUBLISHED"]);

function adminValidationError(message: string) {
  const error = new Error(message);
  error.name = "AdminAreaValidationError";
  Object.assign(error, {
    code: "INVALID_AREA_REQUEST",
    statusCode: 400,
  });
  return error;
}

function isOptionalString(value: unknown) {
  return value === undefined || typeof value === "string";
}

/*
 * URL Protocol Security:
 * Strictly enforces http: and https: protocols on user/admin-supplied URLs to prevent
 * Stored XSS via executable or browser-sensitive schemes (e.g. javascript:, data:, vbscript:).
 */
function isValidOptionalHttpUrl(value: unknown): boolean {
  if (value === undefined || value === null || value === "") {
    return true;
  }

  if (typeof value !== "string") {
    return false;
  }

  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function validateOptionalFields(body: AdminCreateAreaBody) {
  return (
    isOptionalString(body.description) &&
    isValidOptionalHttpUrl(body.logoUrl) &&
    isValidOptionalHttpUrl(body.websiteUrl) &&
    (body.publishStatus === undefined ||
      (typeof body.publishStatus === "string" &&
        publishStatuses.has(body.publishStatus)))
  );
}

export function validateAdminCreateArea(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  const body = req.body as AdminCreateAreaBody;

  if (
    typeof body.name !== "string" ||
    body.name.trim() === "" ||
    typeof body.slug !== "string" ||
    body.slug.trim() === "" ||
    !validateOptionalFields(body)
  ) {
    next(adminValidationError("Name and slug are required strings"));
    return;
  }

  next();
}

export function validateAdminUpdateArea(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  const body = req.body as AdminUpdateAreaBody;
  const allowedFields = [
    "name",
    "slug",
    "description",
    "logoUrl",
    "websiteUrl",
    "publishStatus",
  ];
  const hasOnlyAllowedFields = Object.keys(body).every((key) =>
    allowedFields.includes(key),
  );

  if (
    !hasOnlyAllowedFields ||
    (body.name !== undefined &&
      (typeof body.name !== "string" || body.name.trim() === "")) ||
    (body.slug !== undefined &&
      (typeof body.slug !== "string" || body.slug.trim() === "")) ||
    !validateOptionalFields(body)
  ) {
    next(adminValidationError("Area update contains invalid fields"));
    return;
  }

  next();
}

export function validateAdminAreaId(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  if (typeof req.params.id !== "string" || req.params.id.trim() === "") {
    next(adminValidationError("Area id is required"));
    return;
  }

  next();
}

export function validateAreaParams(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  const { areaSlug } = req.params;

  if (typeof areaSlug !== "string" || areaSlug.trim() === "") {
    const error = new Error("Invalid area route parameters");
    error.name = "InvalidAreaParamsError";
    Object.assign(error, {
      code: "INVALID_AREA_PARAMS",
      statusCode: 400,
    });
    next(error);
    return;
  }

  next();
}
