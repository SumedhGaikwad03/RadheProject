/*
 * PURPOSE:
 * Public HTTP controller for shareable Project Enquiry Forms (/api/forms/:slug).
 *
 * FLOW:
 * Public Form Routes -> enquiry-form.controller.ts -> enquiry-form.service.ts -> HTTP JSON.
 *
 * RESPONSIBILITY:
 * Serves public form metadata with edge cache headers and handles public lead submissions
 * into the existing lead pipeline with strict private no-cache headers.
 */

import type { NextFunction, Request, Response } from "express";
import { CACHE_POLICY_CATALOG, CACHE_POLICY_PRIVATE } from "../../constants/cache.js";
import {
  getPublicEnquiryForm,
  submitPublicEnquiryForm,
} from "../../services/enquiry-form.service.js";

export async function getPublicEnquiryFormController(
  req: Request<{ slug: string }>,
  res: Response,
  next: NextFunction,
) {
  try {
    const result = await getPublicEnquiryForm(req.params.slug);
    res
      .setHeader("Cache-Control", CACHE_POLICY_CATALOG)
      .status(200)
      .json(result);
  } catch (error) {
    next(error);
  }
}

export async function submitPublicEnquiryFormController(
  req: Request<{ slug: string }>,
  res: Response,
  next: NextFunction,
) {
  try {
    const result = await submitPublicEnquiryForm(req.params.slug, req.body);
    res
      .setHeader("Cache-Control", CACHE_POLICY_PRIVATE)
      .status(201)
      .json(result);
  } catch (error) {
    next(error);
  }
}
