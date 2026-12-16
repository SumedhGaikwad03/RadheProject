/*
 * PURPOSE:
 * Admin HTTP controller for EnquiryForm management.
 *
 * FLOW:
 * Admin Form Routes -> enquiry-form.controller.ts -> enquiry-form.service.ts -> HTTP JSON.
 *
 * RESPONSIBILITY:
 * Handles request extraction and response formatting for listing, retrieving, creating,
 * updating, and deleting 1-to-1 project enquiry forms.
 */

import type { NextFunction, Request, Response } from "express";
import {
  createEnquiryForm,
  deleteEnquiryForm,
  getEnquiryFormById,
  listEnquiryForms,
  updateEnquiryForm,
} from "../../services/enquiry-form.service.js";

export async function listEnquiryFormsController(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    res.status(200).json(await listEnquiryForms());
  } catch (error) {
    next(error);
  }
}

export async function getEnquiryFormController(
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction,
) {
  try {
    res.status(200).json(await getEnquiryFormById(req.params.id));
  } catch (error) {
    next(error);
  }
}

export async function createEnquiryFormController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    res.status(201).json(await createEnquiryForm(req.body));
  } catch (error) {
    next(error);
  }
}

export async function updateEnquiryFormController(
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction,
) {
  try {
    res.status(200).json(await updateEnquiryForm(req.params.id, req.body));
  } catch (error) {
    next(error);
  }
}

export async function deleteEnquiryFormController(
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction,
) {
  try {
    res.status(200).json(await deleteEnquiryForm(req.params.id));
  } catch (error) {
    next(error);
  }
}
