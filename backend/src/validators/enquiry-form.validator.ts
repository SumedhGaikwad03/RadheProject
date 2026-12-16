/*
 * PURPOSE:
 * Input validation middleware for admin and public EnquiryForm endpoints.
 *
 * FLOW:
 * Express Routes -> enquiry-form.validator.ts -> Controllers.
 *
 * RESPONSIBILITY:
 * Validates UUID params, URL-safe form slugs, admin create/update payloads,
 * and public form lead submissions using shared phone/date validation rules.
 */

import type { NextFunction, Request, Response } from "express";
import {
  isValidFutureOrTodayDateString,
  normalizeIndianPhone,
} from "./lead.validator.js";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const VALID_VISIT_TIMES = new Set(["Morning", "Afternoon", "Evening"]);

function validationError(message: string) {
  const error = new Error(message);
  error.name = "EnquiryFormValidationError";
  Object.assign(error, { code: "INVALID_FORM_REQUEST", statusCode: 400 });
  return error;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasOnlyFields(value: unknown, fields: string[]) {
  return isRecord(value) && Object.keys(value).every((key) => fields.includes(key));
}

function isValidSlug(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length >= 1 &&
    value.length <= 120 &&
    SLUG_REGEX.test(value)
  );
}

export function validateAdminFormId(
  req: Request<{ id: string }>,
  _res: Response,
  next: NextFunction,
) {
  if (!UUID_REGEX.test(req.params.id)) {
    next(validationError("Invalid form id"));
    return;
  }
  next();
}

export function validatePublicFormSlug(
  req: Request<{ slug: string }>,
  _res: Response,
  next: NextFunction,
) {
  if (!isValidSlug(req.params.slug)) {
    next(validationError("Invalid form slug"));
    return;
  }
  next();
}

export function validateCreateEnquiryForm(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  const body = req.body as Record<string, unknown>;

  if (
    !hasOnlyFields(body, ["projectId", "title", "subtitle", "slug", "isActive"]) ||
    typeof body.projectId !== "string" ||
    !UUID_REGEX.test(body.projectId) ||
    (body.title !== undefined &&
      (typeof body.title !== "string" || body.title.trim().length > 160)) ||
    (body.subtitle !== undefined &&
      body.subtitle !== null &&
      (typeof body.subtitle !== "string" || body.subtitle.trim().length > 300)) ||
    (body.slug !== undefined && !isValidSlug(body.slug)) ||
    (body.isActive !== undefined && typeof body.isActive !== "boolean")
  ) {
    next(validationError("Invalid enquiry form payload"));
    return;
  }

  next();
}

export function validateUpdateEnquiryForm(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  const body = req.body as Record<string, unknown>;
  const allowed = ["title", "subtitle", "slug", "isActive"];

  if (
    !hasOnlyFields(body, allowed) ||
    Object.keys(body).length === 0 ||
    (body.title !== undefined &&
      (typeof body.title !== "string" ||
        body.title.trim() === "" ||
        body.title.trim().length > 160)) ||
    (body.subtitle !== undefined &&
      body.subtitle !== null &&
      (typeof body.subtitle !== "string" || body.subtitle.trim().length > 300)) ||
    (body.slug !== undefined && !isValidSlug(body.slug)) ||
    (body.isActive !== undefined && typeof body.isActive !== "boolean")
  ) {
    next(validationError("Invalid enquiry form update payload"));
    return;
  }

  next();
}

export function validateSubmitPublicFormLead(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  const body = req.body as Record<string, unknown>;
  const normalizedPhone = normalizeIndianPhone(body?.phone);
  const validName =
    typeof body?.name === "string" &&
    body.name.trim() !== "" &&
    body.name.trim().length <= 160;
  const validEmail =
    body?.email === undefined ||
    (typeof body.email === "string" &&
      body.email.length <= 254 &&
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email));
  const validVisitDate =
    body?.visitDate === undefined || isValidFutureOrTodayDateString(body.visitDate);
  const validVisitTime =
    body?.visitTime === undefined ||
    (typeof body.visitTime === "string" && VALID_VISIT_TIMES.has(body.visitTime));

  if (
    !hasOnlyFields(body, [
      "name",
      "phone",
      "email",
      "visitDate",
      "visitTime",
      "message",
    ]) ||
    !validName ||
    !normalizedPhone ||
    !validEmail ||
    !validVisitDate ||
    !validVisitTime ||
    (body?.message !== undefined &&
      (typeof body.message !== "string" || body.message.length > 2000))
  ) {
    next(validationError("Name and valid phone number are required"));
    return;
  }

  body.name = (body.name as string).trim();
  body.phone = normalizedPhone;
  next();
}
