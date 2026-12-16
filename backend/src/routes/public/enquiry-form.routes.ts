/*
 * PURPOSE:
 * Public routes for loading and submitting shareable Project Enquiry Forms (/api/forms/:slug).
 *
 * FLOW:
 * Public Form Routes -> Rate Limiter / Validators -> Public Form Controller.
 */

import express, { Router } from "express";
import rateLimit from "express-rate-limit";
import {
  getPublicEnquiryFormController,
  submitPublicEnquiryFormController,
} from "../../controllers/public/enquiry-form.controller.js";
import {
  validatePublicFormSlug,
  validateSubmitPublicFormLead,
} from "../../validators/enquiry-form.validator.js";

const formSubmissionLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    error: {
      code: "LEAD_RATE_LIMITED",
      message: "Too many lead submissions. Please try again later.",
    },
  },
});

const router = Router();
router.use(express.json());

router.get("/:slug", validatePublicFormSlug, getPublicEnquiryFormController);
router.post(
  "/:slug/leads",
  formSubmissionLimiter,
  validatePublicFormSlug,
  validateSubmitPublicFormLead,
  submitPublicEnquiryFormController,
);

export default router;
