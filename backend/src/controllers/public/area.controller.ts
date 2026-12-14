/*
 * PURPOSE:
 * Public area HTTP controller.
 *
 * FLOW:
 * Public Area Discovery Flow
 *
 * RESPONSIBILITY:
 * Handles incoming public GET /api/areas/:areaSlug requests,
 * invokes getPublicArea service, and returns JSON response with HTTP 200.
 */

import type { NextFunction, Request, Response } from "express";
import { getPublicArea } from "../../services/area.service.js";
import { CACHE_POLICY_CATALOG } from "../../constants/cache.js";

type AreaRouteParams = {
  areaSlug: string;
};

export async function getPublicAreaController(
  req: Request<AreaRouteParams>,
  res: Response,
  next: NextFunction,
) {
  try {
    const response = await getPublicArea(req.params.areaSlug);
    res
      .setHeader("Cache-Control", CACHE_POLICY_CATALOG)
      .status(200)
      .json(response);
  } catch (error) {
    next(error);
  }
}
