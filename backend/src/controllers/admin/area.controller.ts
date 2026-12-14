/*
 * PURPOSE:
 * Admin area HTTP controller.
 *
 * FLOW:
 * Admin Area Management Flow
 *
 * RESPONSIBILITY:
 * Handles incoming authenticated admin area requests (create, list, getById, update),
 * formats input payloads, and returns corresponding JSON responses.
 */

import type { NextFunction, Request, Response } from "express";
import {
  createArea,
  getAreaById,
  listAreas,
  updateArea,
  type CreateAreaInput,
  type UpdateAreaInput,
} from "../../services/area.service.js";
import type {
  AdminCreateAreaBody,
  AdminUpdateAreaBody,
} from "../../validators/area.validator.js";

import type { PublishStatus } from "../../../generated/prisma/enums.js";

type AreaIdParams = { id: string };

export async function createAreaController(
  req: Request<{}, unknown, AdminCreateAreaBody>,
  res: Response,
  next: NextFunction,
) {
  try {
    const body = req.body;
    const response = await createArea({
      name: body.name as string,
      slug: body.slug as string,
      description: body.description as string | undefined,
      logoUrl: body.logoUrl as string | undefined,
      websiteUrl: body.websiteUrl as string | undefined,
      publishStatus: body.publishStatus as PublishStatus | undefined,
    } satisfies CreateAreaInput);
    res.status(201).json(response);
  } catch (error) {
    next(error);
  }
}

export async function listAreasController(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    res.status(200).json(await listAreas());
  } catch (error) {
    next(error);
  }
}

export async function getAreaController(
  req: Request<AreaIdParams>,
  res: Response,
  next: NextFunction,
) {
  try {
    res.status(200).json(await getAreaById(req.params.id));
  } catch (error) {
    next(error);
  }
}

export async function updateAreaController(
  req: Request<AreaIdParams, unknown, AdminUpdateAreaBody>,
  res: Response,
  next: NextFunction,
) {
  try {
    const body = req.body as UpdateAreaInput;
    res.status(200).json(await updateArea(req.params.id, body));
  } catch (error) {
    next(error);
  }
}
