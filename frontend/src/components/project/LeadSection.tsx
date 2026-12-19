/*
 * PURPOSE:
 * Renders the project enquiry and lead capture form on the public project page.
 *
 * FLOW:
 * Lead / Enquiry Flow: ProjectPage -> LeadSection -> createLead API.
 *
 * RESPONSIBILITY:
 * Handles consumer contact input, automatically binds project and selected configuration context,
 * submits enquiry payload via createLead API, and renders submission status.
 */

import { FormEvent, useEffect, useState } from "react";
import type { RefObject } from "react";
import { createLead, LeadApiError } from "../../api/lead";
import type { Configuration, Project } from "../../types/project";
import type { SiteContact } from "../../types/site";
import {
  buildWhatsAppUrl,
  validateLeadContactFields,
} from "../../utils/lead-validation";

type LeadSectionProps = {
  project: Project;
  selectedConfigurationId?: string | null;
  contactRef?: RefObject<HTMLFormElement | null>;
  contact?: SiteContact | null;
};

type LeadFormState = {
  name: string;
  phone: string;
  email: string;
  configurationId: string;
  message: string;
};

const initialForm: LeadFormState = {
  name: "",
  phone: "",
  email: "",
  configurationId: "",
  message: "",
};

export function LeadSection({
  project,
  selectedConfigurationId,
  contactRef,
  contact,
}: LeadSectionProps) {
  const [form, setForm] = useState<LeadFormState>({
    ...initialForm,
    configurationId: selectedConfigurationId ?? "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedName, setSubmittedName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Synchronize configuration selection from the ProjectPage orchestrator / URL
  useEffect(() => {
    setForm((current) => ({
      ...current,
      configurationId: selectedConfigurationId ?? "",
    }));
  }, [selectedConfigurationId]);

  function updateField(field: keyof LeadFormState, value: string) {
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
        projectId: project.id,
        ...(form.configurationId
          ? { configurationId: form.configurationId }
          : {}),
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
      ? `Hi, I just enquired about ${project.name}. My name is ${submittedName}.`
      : `Hi, I would like details about ${project.name}.`,
  );

  return (
    <section className="project-lead-section" aria-labelledby="project-lead-heading">
      <div className="project-lead-card">
        <span className="section-eyebrow">ENQUIRE</span>
        <h2 id="project-lead-heading" className="project-lead-title">
          Interested in {project.name}?
        </h2>
        <p className="project-lead-subtitle">
          Connect with our real-estate team for pricing, availability, and exclusive site visits.
        </p>

        {submittedName && (
          <div className="project-lead-success" role="status">
            <p>Your enquiry for {project.name} has been submitted. Our team will reach out shortly.</p>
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
          <div className="project-lead-error" role="alert">
            <p>{error}</p>
          </div>
        )}

        <form ref={contactRef} onSubmit={handleSubmit} className="project-lead-form" noValidate>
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
                onChange={(event) => updateField("name", event.target.value)}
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
                onChange={(event) => updateField("phone", event.target.value)}
                placeholder="+91 98765 43210"
                className="form-input"
              />
            </label>
          </div>

          <div className="form-group-row">
            <label className="form-label">
              <span className="form-label-text">
                Email <span className="optional-tag">(optional)</span>
              </span>
              <input
                type="email"
                autoComplete="email"
                value={form.email}
                onChange={(event) => updateField("email", event.target.value)}
                placeholder="name@example.com"
                className="form-input"
              />
            </label>

            {project.configurations.length > 0 && (
              <label className="form-label">
                <span className="form-label-text">
                  Preferred Configuration <span className="optional-tag">(optional)</span>
                </span>
                <select
                  value={form.configurationId}
                  onChange={(event) => updateField("configurationId", event.target.value)}
                  className="form-select"
                >
                  <option value="">Any configuration</option>
                  {project.configurations.map((config: Configuration) => (
                    <option key={config.id} value={config.id}>
                      {config.name} ({config.bhk} BHK)
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>

          <label className="form-label">
            <span className="form-label-text">
              Message <span className="optional-tag">(optional)</span>
            </span>
            <textarea
              rows={3}
              value={form.message}
              onChange={(event) => updateField("message", event.target.value)}
              placeholder={`Share what you're looking for at ${project.name}...`}
              className="form-textarea"
            />
          </label>

          <div className="lead-form-actions">
            <button
              type="submit"
              disabled={isSubmitting}
              className="project-lead-submit-btn"
            >
              {isSubmitting ? "Submitting..." : `Enquire about ${project.name} →`}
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