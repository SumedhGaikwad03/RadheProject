/*
 * PURPOSE:
 * Admin routes for 1-to-1 Project Enquiry Form CRUD management.
 *
 * FLOW:
 * Admin Auth Middleware -> Validators -> Admin Enquiry Form Controller.
 */

import express, { Router } from "express";
import {
  createEnquiryFormController,
  deleteEnquiryFormController,
  getEnquiryFormController,
  listEnquiryFormsController,
  updateEnquiryFormController,
} from "../../controllers/admin/enquiry-form.controller.js";
import { requireFounderAuthentication } from "../../middleware/auth.middleware.js";
import {
  validateAdminFormId,
  validateCreateEnquiryForm,
  validateUpdateEnquiryForm,
} from "../../validators/enquiry-form.validator.js";

const router = Router();

router.use(requireFounderAuthentication);
router.use(express.json());

router.get("/", listEnquiryFormsController);
router.post("/", validateCreateEnquiryForm, createEnquiryFormController);
router.get("/:id", validateAdminFormId, getEnquiryFormController);
router.patch(
  "/:id",
  validateAdminFormId,
  validateUpdateEnquiryForm,
  updateEnquiryFormController,
);
router.delete("/:id", validateAdminFormId, deleteEnquiryFormController);

export default router;
