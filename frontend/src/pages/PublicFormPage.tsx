/*
 * PURPOSE:
 * Standalone Lead-Generation Form Page for a shared project link (/f/:slug).
 *
 * FLOW:
 * Public route /f/:slug -> getPublicForm(slug) -> Submit -> POST /api/forms/:slug/leads -> Lead Pipeline + WhatsApp CTA.
 *
 * RESPONSIBILITY:
 * Renders a distraction-free, mobile-fast lead generation form tied 1-to-1 to a Project
 * using the general enquiry fields, and provides an instant WhatsApp chat handoff upon submission.
 */

import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  getPublicForm,
  PublicFormApiError,
  submitPublicFormLead,
  type PublicFormData,
} from "../api/public-form";
import { getOptimizedImageUrl } from "../utils/image";
import "../styles/enquiry.css";

type TimeSlotType = "Morning" | "Afternoon" | "Evening";

const TIME_SLOT_OPTIONS: Array<{ id: TimeSlotType; label: string; timeRange: string }> = [
  { id: "Morning", label: "Morning", timeRange: "10 AM – 1 PM" },
  { id: "Afternoon", label: "Afternoon", timeRange: "1 PM – 5 PM" },
  { id: "Evening", label: "Evening", timeRange: "5 PM – 8 PM" },
];

function getTodayISTDateString(): string {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
  } catch {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }
}

function buildWhatsAppUrl(
  whatsappUrl: string | null | undefined,
  phone: string | null | undefined,
  text: string,
): string | null {
  if (whatsappUrl) {
    try {
      const parsed = new URL(whatsappUrl);
      parsed.searchParams.set("text", text);
      return parsed.toString();
    } catch {
      // Fallback below
    }
  }
  const digits = (phone || "").replace(/[^0-9]/g, "");
  if (digits) {
    return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
  }
  return null;
}

export function PublicFormPage() {
  const { slug = "" } = useParams<{ slug: string }>();

  const [formMeta, setFormMeta] = useState<PublicFormData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [showOptional, setShowOptional] = useState(false);
  const [budgetPref, setBudgetPref] = useState("");
  const [email, setEmail] = useState("");
  const [preferredDate, setPreferredDate] = useState("");
  const [timeSlot, setTimeSlot] = useState<TimeSlotType | "">("");
  const [notes, setNotes] = useState("");

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedInfo, setSubmittedInfo] = useState<{
    visitorName: string;
    visitorPhone: string;
    projectName: string;
  } | null>(null);

  const todayStr = getTodayISTDateString();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    if (!slug) {
      setNotFound(true);
      setIsLoading(false);
      return;
    }

    const controller = new AbortController();
    setIsLoading(true);
    setNotFound(false);

    getPublicForm(slug, controller.signal)
      .then((data) => {
        setFormMeta(data);
        document.title = `${data.title} | ${data.contact.siteName || "Radhe"}`;
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        setNotFound(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      });

    return () => controller.abort();
  }, [slug]);

  function validate(): boolean {
    const newErrors: Record<string, string> = {};
    if (!name.trim()) {
      newErrors.name = "Please enter your full name.";
    }

    const cleanPhone = phone.trim().replace(/[\s\-().]/g, "");
    const phoneMatch = cleanPhone.match(/^(?:\+?91|0)?([6-9]\d{9})$/);
    if (!cleanPhone) {
      newErrors.phone = "Please enter your mobile number.";
    } else if (!phoneMatch) {
      newErrors.phone = "Please enter a valid 10-digit Indian mobile number.";
    }

    if (preferredDate && preferredDate < todayStr) {
      newErrors.preferredDate = "Visit date cannot be in the past.";
    }

    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      newErrors.email = "Please enter a valid email address.";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitError(null);
    if (!validate() || !slug) return;

    setSubmitting(true);

    const optionalLines: string[] = [];
    if (budgetPref.trim()) {
      optionalLines.push(`Budget: ${budgetPref.trim()}`);
    }
    if (notes.trim()) {
      optionalLines.push(`Notes:\n${notes.trim()}`);
    }
    const formattedMessage =
      optionalLines.length > 0 ? optionalLines.join("\n") : undefined;

    try {
      const result = await submitPublicFormLead(slug, {
        name: name.trim(),
        phone: phone.trim(),
        ...(email.trim() ? { email: email.trim() } : {}),
        ...(preferredDate ? { visitDate: preferredDate } : {}),
        ...(preferredDate && timeSlot ? { visitTime: timeSlot } : {}),
        ...(formattedMessage ? { message: formattedMessage } : {}),
      });

      setSubmittedInfo({
        visitorName: name.trim(),
        visitorPhone: phone.trim(),
        projectName: result.projectName,
      });
    } catch (err) {
      if (err instanceof PublicFormApiError) {
        if (err.code === "FORM_INACTIVE") {
          setFormMeta((prev) => (prev ? { ...prev, isActive: false } : prev));
        } else {
          setSubmitError(err.message || "Unable to submit enquiry right now.");
        }
      } else {
        setSubmitError("Unable to submit enquiry right now. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  const backdropUrl = formMeta?.project?.heroImage?.url
    ? getOptimizedImageUrl(formMeta.project.heroImage.url, { width: 1600 })
    : null;

  const projectHref =
    formMeta?.project?.isPublicPageLive
      ? `/${formMeta.project.areaSlug}/${formMeta.project.locationSlug}/${formMeta.project.slug}`
      : "/";

  const whatsappText = submittedInfo
    ? `Hi, I just enquired about ${submittedInfo.projectName}${
        formMeta?.project?.locationName ? ` (${formMeta.project.locationName})` : ""
      }. My name is ${submittedInfo.visitorName}.`
    : `Hi, I would like details about ${formMeta?.project?.name || "your properties"}.`;

  const whatsappHref = buildWhatsAppUrl(
    formMeta?.contact.whatsappUrl,
    formMeta?.contact.phone,
    whatsappText,
  );

  return (
    <div className="enquiry-page-wrapper">
      <div className="enquiry-backdrop-wrapper" aria-hidden="true">
        {backdropUrl && (
          <img
            src={backdropUrl}
            alt={formMeta?.project?.heroImage?.altText || formMeta?.project?.name || ""}
            className="enquiry-backdrop-image"
            loading="eager"
            decoding="async"
          />
        )}
        <div className="enquiry-backdrop-scrim" />
      </div>

      <main className="enquiry-container">
        <div className="enquiry-form-card">
          {isLoading ? (
            <div className="enquiry-success-view" aria-busy="true">
              <div className="enquiry-brass-accent" aria-hidden="true" />
              <p className="enquiry-subtitle">Loading enquiry form...</p>
            </div>
          ) : notFound || !formMeta ? (
            <div className="enquiry-success-view">
              <div className="enquiry-brass-accent" aria-hidden="true" />
              <h1 className="enquiry-success-title">Form Not Found</h1>
              <p className="enquiry-success-text">
                This enquiry link is unavailable. You can submit a general enquiry instead.
              </p>
              <div className="enquiry-success-actions">
                <Link to="/enquiry" className="enquiry-btn-primary">
                  Open General Enquiry
                </Link>
              </div>
            </div>
          ) : !formMeta.isActive ? (
            <div className="enquiry-success-view">
              <div className="enquiry-brass-accent" aria-hidden="true" />
              <h1 className="enquiry-success-title">Enquiries Paused</h1>
              <p className="enquiry-success-text">
                This form link is currently paused. Reach our team directly on WhatsApp or explore other listings.
              </p>
              <div className="enquiry-success-actions enquiry-success-actions--stack">
                {whatsappHref && (
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="enquiry-btn-whatsapp"
                  >
                    Chat on WhatsApp →
                  </a>
                )}
                <Link to="/" className="enquiry-btn-primary">
                  Explore Properties
                </Link>
              </div>
            </div>
          ) : submittedInfo ? (
            <div className="enquiry-success-view">
              <div className="enquiry-success-icon" aria-hidden="true">
                ✓
              </div>
              <div className="enquiry-brass-accent" aria-hidden="true" />
              <h1 className="enquiry-success-title">Enquiry Received</h1>
              <p className="enquiry-success-text">
                Thank you, {submittedInfo.visitorName}. We have logged your enquiry for{" "}
                <strong>{submittedInfo.projectName}</strong> and our team will connect shortly.
              </p>
              <div className="enquiry-success-actions enquiry-success-actions--stack">
                {whatsappHref && (
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="enquiry-btn-whatsapp"
                  >
                    Chat on WhatsApp Now →
                  </a>
                )}
                <Link to={projectHref} className="enquiry-btn-secondary">
                  {formMeta.project?.isPublicPageLive
                    ? "View Project Details"
                    : "Explore All Properties"}
                </Link>
              </div>
            </div>
          ) : (
            <>
              <header className="enquiry-header">
                <div className="enquiry-brass-accent" aria-hidden="true" />
                {formMeta.project && (
                  <p className="enquiry-context-pill">
                    {formMeta.project.areaName} · {formMeta.project.locationName}
                  </p>
                )}
                <h1 className="enquiry-title">{formMeta.title}</h1>
                <p className="enquiry-subtitle">
                  {formMeta.subtitle ||
                    "Share your contact details for floor plans, pricing, and instant assistance."}
                </p>
              </header>

              <form onSubmit={handleSubmit} noValidate>
                {submitError && (
                  <div className="enquiry-feedback-error" role="alert">
                    {submitError}
                  </div>
                )}

                <section className="enquiry-section">
                  <div className="enquiry-grid">
                    <div className="enquiry-field">
                      <label htmlFor="lead-form-name" className="enquiry-label">
                        Full name <span className="required" aria-hidden="true">*</span>
                      </label>
                      <input
                        id="lead-form-name"
                        type="text"
                        className={`enquiry-input ${errors.name ? "has-error" : ""}`}
                        placeholder="Your full name"
                        value={name}
                        onChange={(e) => {
                          setName(e.target.value);
                          if (errors.name) setErrors((prev) => ({ ...prev, name: "" }));
                        }}
                        required
                        aria-required="true"
                        aria-invalid={!!errors.name}
                      />
                      {errors.name && <span className="enquiry-error-text">{errors.name}</span>}
                    </div>

                    <div className="enquiry-field">
                      <label htmlFor="lead-form-phone" className="enquiry-label">
                        Mobile number <span className="required" aria-hidden="true">*</span>
                      </label>
                      <input
                        id="lead-form-phone"
                        type="tel"
                        className={`enquiry-input ${errors.phone ? "has-error" : ""}`}
                        placeholder="10-digit mobile number"
                        value={phone}
                        onChange={(e) => {
                          setPhone(e.target.value);
                          if (errors.phone) setErrors((prev) => ({ ...prev, phone: "" }));
                        }}
                        required
                        aria-required="true"
                        aria-invalid={!!errors.phone}
                      />
                      {errors.phone && <span className="enquiry-error-text">{errors.phone}</span>}
                    </div>
                  </div>
                </section>

                <div className="enquiry-optional-section">
                  <button
                    type="button"
                    className="enquiry-optional-toggle"
                    onClick={() => setShowOptional((prev) => !prev)}
                    aria-expanded={showOptional}
                  >
                    <div className="enquiry-optional-toggle-text">
                      <span className="enquiry-optional-toggle-title">
                        {showOptional
                          ? "− Hide additional details"
                          : "＋ Add budget, visit date, email & notes (optional)"}
                      </span>
                    </div>
                    <span className="enquiry-optional-toggle-icon" aria-hidden="true">
                      {showOptional ? "▲" : "▼"}
                    </span>
                  </button>

                  {showOptional && (
                    <div className="enquiry-optional-content">
                      <div className="enquiry-grid">
                        <div className="enquiry-field">
                          <label htmlFor="lead-form-budget" className="enquiry-label">
                            Budget <span className="enquiry-label-optional">(Optional)</span>
                          </label>
                          <input
                            id="lead-form-budget"
                            type="text"
                            className="enquiry-input"
                            placeholder="e.g. ₹1.5 Cr – ₹2.5 Cr"
                            value={budgetPref}
                            onChange={(e) => setBudgetPref(e.target.value)}
                          />
                        </div>

                        <div className="enquiry-field">
                          <label htmlFor="lead-form-email" className="enquiry-label">
                            Email <span className="enquiry-label-optional">(Optional)</span>
                          </label>
                          <input
                            id="lead-form-email"
                            type="email"
                            className={`enquiry-input ${errors.email ? "has-error" : ""}`}
                            placeholder="name@example.com"
                            value={email}
                            onChange={(e) => {
                              setEmail(e.target.value);
                              if (errors.email) setErrors((prev) => ({ ...prev, email: "" }));
                            }}
                            aria-invalid={!!errors.email}
                          />
                          {errors.email && <span className="enquiry-error-text">{errors.email}</span>}
                        </div>

                        <div className="enquiry-field full-width">
                          <label htmlFor="lead-form-date" className="enquiry-label">
                            Preferred visit date <span className="enquiry-label-optional">(Optional)</span>
                          </label>
                          <input
                            id="lead-form-date"
                            type="date"
                            min={todayStr}
                            className={`enquiry-input ${errors.preferredDate ? "has-error" : ""}`}
                            value={preferredDate}
                            onChange={(e) => {
                              setPreferredDate(e.target.value);
                              if (errors.preferredDate) {
                                setErrors((prev) => ({ ...prev, preferredDate: "" }));
                              }
                            }}
                            aria-invalid={!!errors.preferredDate}
                          />
                          {errors.preferredDate && (
                            <span className="enquiry-error-text">{errors.preferredDate}</span>
                          )}
                        </div>

                        {preferredDate && (
                          <div className="enquiry-field full-width">
                            <label className="enquiry-label">
                              Preferred time <span className="enquiry-label-optional">(Optional)</span>
                            </label>
                            <div className="enquiry-chips-group" role="radiogroup" aria-label="Preferred visit time">
                              {TIME_SLOT_OPTIONS.map((slot) => (
                                <button
                                  key={slot.id}
                                  type="button"
                                  role="radio"
                                  aria-checked={timeSlot === slot.id}
                                  className={`enquiry-chip ${timeSlot === slot.id ? "active" : ""}`}
                                  onClick={() => setTimeSlot(timeSlot === slot.id ? "" : slot.id)}
                                >
                                  <span className="enquiry-chip-label">{slot.label}</span>
                                  <span className="enquiry-chip-time">{slot.timeRange}</span>
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        <div className="enquiry-field full-width">
                          <label htmlFor="lead-form-notes" className="enquiry-label">
                            Requirements or notes <span className="enquiry-label-optional">(Optional)</span>
                          </label>
                          <textarea
                            id="lead-form-notes"
                            className="enquiry-textarea"
                            placeholder="Configuration preference, callback time, or questions..."
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  className="enquiry-submit-btn"
                  disabled={submitting}
                >
                  {submitting ? "Submitting..." : "Enquire Now →"}
                </button>
              </form>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
