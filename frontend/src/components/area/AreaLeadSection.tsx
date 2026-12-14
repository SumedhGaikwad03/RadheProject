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

type AreaLeadSectionProps = {
  area: PublicArea;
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

export function AreaLeadSection({ area }: AreaLeadSectionProps) {
  const [form, setForm] = useState<AreaLeadFormState>(initialForm);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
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
    setSubmitted(false);

    if (!form.name.trim() || !form.phone.trim()) {
      setError("Name and phone number are required.");
      return;
    }

    setIsSubmitting(true);

    try {
      await createLead({
        name: form.name.trim(),
        phone: form.phone.trim(),
        ...(form.email.trim() ? { email: form.email.trim() } : {}),
        areaId: area.id,
        ...(form.message.trim() ? { message: form.message.trim() } : {}),
      });

      setForm(initialForm);
      setSubmitted(true);
    } catch (submitError) {
      setError(
        submitError instanceof LeadApiError
          ? "We could not submit your enquiry. Please try again."
          : "We could not submit your enquiry. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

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

        {submitted && (
          <div className="area-lead-success" role="status">
            <p>Your enquiry for {area.name} has been submitted. Our team will reach out shortly.</p>
          </div>
        )}

        {error && (
          <div className="area-lead-error" role="alert">
            <p>{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="area-lead-form">
          <div className="form-group-row">
            <label className="form-label">
              Name <span className="required-star">*</span>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => updateField("name", e.target.value)}
                placeholder="Your full name"
                className="form-input"
              />
            </label>

            <label className="form-label">
              Phone <span className="required-star">*</span>
              <input
                type="tel"
                required
                value={form.phone}
                onChange={(e) => updateField("phone", e.target.value)}
                placeholder="Phone number"
                className="form-input"
              />
            </label>
          </div>

          <label className="form-label">
            Email <span className="optional-tag">(optional)</span>
            <input
              type="email"
              value={form.email}
              onChange={(e) => updateField("email", e.target.value)}
              placeholder="Email address"
              className="form-input"
            />
          </label>

          <label className="form-label">
            Message <span className="optional-tag">(optional)</span>
            <textarea
              rows={3}
              value={form.message}
              onChange={(e) => updateField("message", e.target.value)}
              placeholder={`Share what you're looking for in ${area.name}...`}
              className="form-textarea"
            />
          </label>

          <button
            type="submit"
            disabled={isSubmitting}
            className="area-lead-submit-btn"
          >
            {isSubmitting ? "Submitting..." : `Enquire about ${area.name} →`}
          </button>
        </form>
      </div>
    </section>
  );
}
