/*
 * PURPOSE:
 * Public area route definitions.
 *
 * FLOW:
 * Public Area Discovery Flow
 *
 * RESPONSIBILITY:
 * Mounts GET /:areaSlug endpoint with parameter validation and controller dispatch.
 */

import { Router } from "express";
import { getPublicAreaController } from "../../controllers/public/area.controller.js";
import { validateAreaParams } from "../../validators/area.validator.js";

const router = Router();

router.get(
  "/:areaSlug",
  validateAreaParams,
  getPublicAreaController,
);

export default router;
