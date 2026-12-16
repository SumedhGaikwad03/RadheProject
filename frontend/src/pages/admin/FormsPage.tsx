/*
 * PURPOSE:
 * Admin Form Builder & Shareable Link Manager (/admin/forms).
 *
 * FLOW:
 * Admin Navigation -> FormsPage -> GET /api/admin/forms & /api/admin/projects -> Create/Update/Delete -> Copy /f/:slug link.
 *
 * RESPONSIBILITY:
 * Allows Founders to explicitly generate 1-to-1 lead-generation forms for projects,
 * copy shareable URLs, toggle active/paused status, edit title/subtitle, and delete forms.
 */

import type { FormEvent } from "react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AdminApiError } from "../../api/admin-client";
import {
  createEnquiryForm,
  deleteEnquiryForm,
  getEnquiryForms,
  updateEnquiryForm,
} from "../../api/admin-forms";
import { getProjects } from "../../api/admin-projects";
import { AdminLayout } from "../../components/admin/AdminLayout";
import type { AdminEnquiryForm } from "../../types/admin-form";
import type { AdminProject } from "../../types/admin-project";

function buildShareUrl(slug: string) {
  return `${window.location.origin}/f/${slug}`;
}

export function FormsPage() {
  const [forms, setForms] = useState<AdminEnquiryForm[]>([]);
  const [projects, setProjects] = useState<AdminProject[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [banner, setBanner] = useState<{
    message: string;
    shareUrl?: string;
  } | null>(null);

  // Form builder inputs
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [slug, setSlug] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  // Per-row state
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [mutatingId, setMutatingId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editSubtitle, setEditSubtitle] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [formsRes, projectsRes] = await Promise.all([
        getEnquiryForms(),
        getProjects(),
      ]);
      setForms(formsRes.data);
      setProjects(projectsRes.data);
    } catch (err) {
      setError(
        err instanceof AdminApiError
          ? err.message
          : "Unable to load lead forms. Please try again.",
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const formProjectIds = useMemo(
    () => new Set(forms.map((f) => f.projectId)),
    [forms],
  );

  const availableProjects = useMemo(
    () => projects.filter((project) => !formProjectIds.has(project.id)),
    [projects, formProjectIds],
  );

  function handleSelectProject(projectId: string) {
    setSelectedProjectId(projectId);
    const project = projects.find((p) => p.id === projectId);
    if (project) {
      setTitle(project.name);
      setSlug(project.slug);
    } else {
      setTitle("");
      setSlug("");
    }
  }

  async function handleCopyLink(id: string, formSlug: string) {
    const shareUrl = buildShareUrl(formSlug);
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedId(id);
      setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 2000);
    } catch {
      setBanner({ message: "Copy this link manually:", shareUrl });
    }
  }

  async function handleCreateSubmit(event: FormEvent) {
    event.preventDefault();
    if (!selectedProjectId) return;

    setError(null);
    setBanner(null);
    setIsCreating(true);

    try {
      const createdRes = await createEnquiryForm({
        projectId: selectedProjectId,
        ...(title.trim() ? { title: title.trim() } : {}),
        ...(subtitle.trim() ? { subtitle: subtitle.trim() } : {}),
        ...(slug.trim() ? { slug: slug.trim().toLowerCase() } : {}),
      });

      const created = createdRes.data;
      setForms((prev) => [created, ...prev]);
      setSelectedProjectId("");
      setTitle("");
      setSubtitle("");
      setSlug("");
      setBanner({
        message: `Lead form created for ${created.project.name}. Share this link:`,
        shareUrl: buildShareUrl(created.slug),
      });
    } catch (err) {
      setError(
        err instanceof AdminApiError
          ? err.message
          : "Failed to generate form. Please try again.",
      );
    } finally {
      setIsCreating(false);
    }
  }

  async function handleToggleActive(form: AdminEnquiryForm) {
    setError(null);
    setMutatingId(form.id);
    try {
      const res = await updateEnquiryForm(form.id, { isActive: !form.isActive });
      setForms((prev) => prev.map((f) => (f.id === form.id ? res.data : f)));
    } catch (err) {
      setError(err instanceof AdminApiError ? err.message : "Failed to update status.");
    } finally {
      setMutatingId(null);
    }
  }

  async function handleSaveEdit(id: string) {
    if (!editTitle.trim()) return;
    setError(null);
    setMutatingId(id);
    try {
      const res = await updateEnquiryForm(id, {
        title: editTitle.trim(),
        subtitle: editSubtitle.trim() || null,
      });
      setForms((prev) => prev.map((f) => (f.id === id ? res.data : f)));
      setEditingId(null);
    } catch (err) {
      setError(err instanceof AdminApiError ? err.message : "Failed to save changes.");
    } finally {
      setMutatingId(null);
    }
  }

  async function handleDelete(id: string) {
    setError(null);
    setMutatingId(id);
    try {
      await deleteEnquiryForm(id);
      setForms((prev) => prev.filter((f) => f.id !== id));
      setConfirmDeleteId(null);
    } catch (err) {
      setError(err instanceof AdminApiError ? err.message : "Failed to delete form.");
    } finally {
      setMutatingId(null);
    }
  }

  return (
    <AdminLayout>
      <div className="admin-page-heading">
        <div>
          <h1>Lead Forms</h1>
          <p>
            Generate a 1-to-1 lead generation link for any project. Every submission enters your existing lead pipeline with an instant WhatsApp follow-up button.
          </p>
        </div>
        <Link className="admin-action admin-action--secondary" to="/admin/projects">
          Manage Projects
        </Link>
      </div>

      {error && (
        <div className="admin-alert-banner admin-alert-banner--error" role="alert">
          {error}
        </div>
      )}

      {banner && (
        <div className="admin-alert-banner admin-alert-banner--success" role="status">
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.75rem", justifyContent: "space-between", width: "100%" }}>
            <div>
              <strong>{banner.message}</strong>{" "}
              {banner.shareUrl && (
                <a href={banner.shareUrl} target="_blank" rel="noreferrer" style={{ textDecoration: "underline" }}>
                  {banner.shareUrl}
                </a>
              )}
            </div>
            {banner.shareUrl && (
              <button
                type="button"
                className="admin-action admin-action--secondary"
                onClick={() => void handleCopyLink("banner", banner.shareUrl!.split("/f/")[1] || "")}
              >
                {copiedId === "banner" ? "Copied ✓" : "Copy Link"}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Generator Card */}
      <section className="admin-card" style={{ marginBottom: "1.5rem" }}>
        <h2>Generate Project Lead Form</h2>
        {isLoading ? (
          <p>Loading projects...</p>
        ) : availableProjects.length === 0 ? (
          <p>
            {projects.length === 0 ? (
              <>
                No projects exist yet.{" "}
                <Link to="/admin/projects/new">Create a project first</Link> to generate a shareable form.
              </>
            ) : (
              "Every project already has its 1-to-1 lead form generated below."
            )}
          </p>
        ) : (
          <form className="admin-form" onSubmit={handleCreateSubmit}>
            <div style={{ display: "grid", gap: "1rem", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
              <label>
                Project (1-to-1) <span aria-hidden="true">*</span>
                <select
                  required
                  value={selectedProjectId}
                  onChange={(e) => handleSelectProject(e.target.value)}
                >
                  <option value="">Select project...</option>
                  {availableProjects.map((project) => (
                    <option key={project.id} value={project.id}>
                      {project.name} ({project.area.name} · {project.locationName})
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Form Headline
                <input
                  type="text"
                  placeholder="Defaults to project name"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </label>

              <label>
                URL Slug (`/f/...`)
                <input
                  type="text"
                  pattern="[a-z0-9]+(-[a-z0-9]+)*"
                  title="Lowercase letters, numbers, and hyphens only"
                  placeholder="e.g. project-name"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
                />
              </label>
            </div>

            <label>
              Subtitle (Optional)
              <input
                type="text"
                placeholder="e.g. Share your details for floor plans, pricing, and instant WhatsApp support."
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
              />
            </label>

            <div className="admin-form-actions">
              <button
                type="submit"
                className="admin-action admin-action--primary"
                disabled={isCreating || !selectedProjectId}
              >
                {isCreating ? "Generating..." : "Generate Form Link"}
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Existing Forms List */}
      {!isLoading && (
        <section>
          {forms.length === 0 ? (
            <div className="admin-card">
              <p>No lead forms generated yet. Select a project above to create your first shareable link.</p>
            </div>
          ) : (
            <div className="admin-project-list">
              {forms.map((form) => {
                const shareUrl = buildShareUrl(form.slug);
                const isMutating = mutatingId === form.id;

                return (
                  <article className="admin-project-card" key={form.id}>
                    <div className="admin-project-card-main">
                      <div className="admin-project-identity">
                        {editingId === form.id ? (
                          <div style={{ display: "grid", gap: "0.5rem", maxWidth: "28rem" }}>
                            <input
                              type="text"
                              value={editTitle}
                              onChange={(e) => setEditTitle(e.target.value)}
                              aria-label="Form headline"
                            />
                            <input
                              type="text"
                              value={editSubtitle}
                              placeholder="Optional subtitle"
                              onChange={(e) => setEditSubtitle(e.target.value)}
                              aria-label="Form subtitle"
                            />
                            <div style={{ display: "flex", gap: "0.5rem" }}>
                              <button
                                type="button"
                                className="admin-action admin-action--primary"
                                disabled={isMutating}
                                onClick={() => void handleSaveEdit(form.id)}
                              >
                                Save
                              </button>
                              <button
                                type="button"
                                className="admin-action admin-action--secondary"
                                onClick={() => setEditingId(null)}
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div className="admin-project-title-row">
                              <h2>{form.title}</h2>
                              <span
                                className={`admin-badge ${
                                  form.isActive ? "admin-badge--active" : "admin-badge--inactive"
                                }`}
                              >
                                {form.isActive ? "Active" : "Paused"}
                              </span>
                            </div>
                            <p className="admin-project-meta-line">
                              Project: <strong>{form.project.name}</strong> ({form.project.area.name} · {form.project.locationName})
                            </p>
                            {form.subtitle && (
                              <p className="admin-project-meta-line">{form.subtitle}</p>
                            )}
                            <p className="admin-project-meta-line">
                              Link:{" "}
                              <a href={shareUrl} target="_blank" rel="noreferrer">
                                {shareUrl}
                              </a>
                            </p>
                          </>
                        )}
                      </div>

                      <div className="admin-project-status-group">
                        <div className="admin-project-status-item">
                          <span className="admin-project-status-label">Submissions</span>
                          <strong className="admin-project-status-val">{form.leadCount}</strong>
                        </div>
                      </div>
                    </div>

                    <div className="admin-project-card-actions">
                      <button
                        type="button"
                        className="admin-action admin-action--primary"
                        onClick={() => void handleCopyLink(form.id, form.slug)}
                      >
                        {copiedId === form.id ? "Copied ✓" : "Copy Link"}
                      </button>

                      <a
                        className="admin-action admin-action--secondary"
                        href={shareUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Open Form
                      </a>

                      <button
                        type="button"
                        className="admin-action admin-action--secondary"
                        disabled={isMutating}
                        onClick={() => void handleToggleActive(form)}
                      >
                        {form.isActive ? "Pause" : "Activate"}
                      </button>

                      {editingId !== form.id && (
                        <button
                          type="button"
                          className="admin-action admin-action--secondary"
                          onClick={() => {
                            setEditingId(form.id);
                            setEditTitle(form.title);
                            setEditSubtitle(form.subtitle || "");
                          }}
                        >
                          Edit
                        </button>
                      )}

                      {confirmDeleteId === form.id ? (
                        <div style={{ display: "flex", gap: "0.4rem" }}>
                          <button
                            type="button"
                            className="admin-action admin-action--danger"
                            disabled={isMutating}
                            onClick={() => void handleDelete(form.id)}
                          >
                            Confirm Delete
                          </button>
                          <button
                            type="button"
                            className="admin-action admin-action--secondary"
                            onClick={() => setConfirmDeleteId(null)}
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          className="admin-action admin-action--danger"
                          onClick={() => setConfirmDeleteId(form.id)}
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}
    </AdminLayout>
  );
}
