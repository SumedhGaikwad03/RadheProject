/*
 * PURPOSE:
 * Renders the area-level enquiry form on the public Area page.
 *
 * FLOW:
 * Area Enquiry Flow: AreaPage -> AreaLeadSection -> createLead API (areaId context).
 *
 * RESPONSIBILITY:
 * Handles consumer contact input for enquiring directly about an area,
 * automatically binds areaId context (omitting projectId & configurationId),
 * submits enquiry payload via createLead API, and renders submission status.
 */

import { FormEvent, useState } from "react";
import { createLead, LeadApiError } from "../../api/lead";
import type { PublicArea } from "../../types/area";
import type { SiteContact } from "../../types/site";
import {
  buildWhatsAppUrl,
  validateLeadContactFields,
} from "../../utils/lead-validation";

type AreaLeadSectionProps = {
  area: PublicArea;
  contact?: SiteContact | null;
};

type AreaLeadFormState = {
  name: string;
  phone: string;
  email: string;
  message: string;
};

const initialForm: AreaLeadFormState = {
  name: "",
  phone: "",
  email: "",
  message: "",
};

export function AreaLeadSection({ area, contact }: AreaLeadSectionProps) {
  const [form, setForm] = useState<AreaLeadFormState>(initialForm);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedName, setSubmittedName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function updateField(field: keyof AreaLeadFormState, value: string) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError(null);
    setSubmittedName(null);

    const validationMessage = validateLeadContactFields({
      name: form.name,
      phone: form.phone,
      email: form.email,
    });
    if (validationMessage) {
      setError(validationMessage);
      return;
    }

    const visitorName = form.name.trim();
    setIsSubmitting(true);

    try {
      await createLead({
        name: visitorName,
        phone: form.phone.trim(),
        ...(form.email.trim() ? { email: form.email.trim() } : {}),
        areaId: area.id,
        ...(form.message.trim() ? { message: form.message.trim() } : {}),
      });

      setForm(initialForm);
      setSubmittedName(visitorName);
    } catch (submitError) {
      setError(
        submitError instanceof LeadApiError
          ? submitError.message
          : "We could not submit your enquiry. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  const whatsappHref = buildWhatsAppUrl(
    contact?.whatsappUrl,
    contact?.phone,
    submittedName
      ? `Hi, I just enquired about ${area.name}. My name is ${submittedName}.`
      : `Hi, I would like details about projects in ${area.name}.`,
  );

  return (
    <section
      id="area-enquiry"
      className="area-lead-section"
      aria-labelledby="area-enquiry-heading"
    >
      <div className="area-lead-card">
        <span className="section-eyebrow">ENQUIRE</span>
        <h2 id="area-enquiry-heading" className="area-lead-title">
          Interested in {area.name}?
        </h2>
        <p className="area-lead-subtitle">
          Connect with our team for current and upcoming developments in {area.name}.
        </p>

        {submittedName && (
          <div className="area-lead-success" role="status">
            <p>Your enquiry for {area.name} has been submitted. Our team will reach out shortly.</p>
            {whatsappHref && (
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="lead-whatsapp-cta"
              >
                <span aria-hidden="true">💬</span> Chat on WhatsApp →
              </a>
            )}
          </div>
        )}

        {error && (
          <div className="area-lead-error" role="alert">
            <p>{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="area-lead-form" noValidate>
          <div className="form-group-row">
            <label className="form-label">
              <span className="form-label-text">
                Name <span className="required-star">*</span>
              </span>
              <input
                type="text"
                required
                autoComplete="name"
                value={form.name}
                onChange={(e) => updateField("name", e.target.value)}
                placeholder="Your full name"
                className="form-input"
              />
            </label>

            <label className="form-label">
              <span className="form-label-text">
                Phone <span className="required-star">*</span>
              </span>
              <input
                type="tel"
                required
                autoComplete="tel"
                value={form.phone}
                onChange={(e) => updateField("phone", e.target.value)}
                placeholder="+91 98765 43210"
                className="form-input"
              />
            </label>
          </div>

          <label className="form-label">
            <span className="form-label-text">
              Email <span className="optional-tag">(optional)</span>
            </span>
            <input
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={(e) => updateField("email", e.target.value)}
              placeholder="name@example.com"
              className="form-input"
            />
          </label>

          <label className="form-label">
            <span className="form-label-text">
              Message <span className="optional-tag">(optional)</span>
            </span>
            <textarea
              rows={3}
              value={form.message}
              onChange={(e) => updateField("message", e.target.value)}
              placeholder={`Share what you're looking for in ${area.name}...`}
              className="form-textarea"
            />
          </label>

          <div className="lead-form-actions">
            <button
              type="submit"
              disabled={isSubmitting}
              className="area-lead-submit-btn"
            >
              {isSubmitting ? "Submitting..." : `Enquire about ${area.name} →`}
            </button>

            {whatsappHref && !submittedName && (
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="lead-direct-whatsapp-link"
              >
                <span aria-hidden="true">💬</span> WhatsApp us directly
              </a>
            )}
          </div>
        </form>
      </div>
    </section>
  );
}
