/*
 * PURPOSE:
 * Admin area route definitions.
 *
 * FLOW:
 * Admin Area Management Flow
 *
 * RESPONSIBILITY:
 * Mounts authenticated admin area endpoints (POST /, GET /, GET /:id, PATCH /:id)
 * with admin auth middleware and request validation.
 */

import express, { Router } from "express";
import {
  createAreaController,
  getAreaController,
  listAreasController,
  updateAreaController,
} from "../../controllers/admin/area.controller.js";
import { requireFounderAuthentication } from "../../middleware/auth.middleware.js";
import {
  validateAdminCreateArea,
  validateAdminAreaId,
  validateAdminUpdateArea,
} from "../../validators/area.validator.js";

const router = Router();

router.use(requireFounderAuthentication);
router.use(express.json());

router.post("/", validateAdminCreateArea, createAreaController);
router.get("/", listAreasController);
router.get("/:id", validateAdminAreaId, getAreaController);
router.patch(
  "/:id",
  validateAdminAreaId,
  validateAdminUpdateArea,
  updateAreaController,
);

export default router;
