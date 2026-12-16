/*
 * PURPOSE:
 * Admin projects list page.
 *
 * FLOW:
 * Admin Project Management Flow
 *
 * RESPONSIBILITY:
 * Fetches and renders the list of all projects (Draft and Published) for admin management,
 * and provides navigation to create a new project or open its contextual workspace.
 */

import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AdminApiError } from "../../api/admin-client";
import { createEnquiryForm } from "../../api/admin-forms";
import { getProjects, updateProject } from "../../api/admin-projects";
import { AdminLayout } from "../../components/admin/AdminLayout";
import { DeactivateProjectModal } from "../../components/admin/DeactivateProjectModal";
import type { AdminProject, ProjectStatus } from "../../types/admin-project";

export { ProjectFormPage } from "./ProjectFormPage";

function errorMessage(error: unknown) {
  if (!(error instanceof AdminApiError)) return "Something went wrong. Please try again.";
  if (error.status === 400) return "Please check the project details and try again.";
  if (error.status === 404) return "Project not found.";
  if (error.status === 409) return "That project slug is already in use.";
  if (error.status === null) return "Unable to reach the server. Please try again.";
  return "Unable to load projects. Please try again.";
}

function formatLifecycleStatus(status: ProjectStatus): string {
  switch (status) {
    case "READY_TO_MOVE":
      return "Ready to Move";
    case "ONGOING":
      return "Ongoing";
    case "UPCOMING":
      return "Upcoming";
    case "COMPLETED":
      return "Completed";
    case "SOLD_OUT":
      return "Sold Out";
    default:
      return status;
  }
}

export function ProjectsPage() {
  const navigate = useNavigate();

  return (
    <ProjectListPage
      onAdd={() => navigate("/admin/projects/new")}
    />
  );
}

function ProjectListPage({ onAdd }: { onAdd: () => void }) {
  const [projects, setProjects] = useState<AdminProject[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [deactivatingProject, setDeactivatingProject] = useState<AdminProject | null>(null);
  const [isUpdatingId, setIsUpdatingId] = useState<string | null>(null);
  const [copiedProjectId, setCopiedProjectId] = useState<string | null>(null);
  const [generatingFormId, setGeneratingFormId] = useState<string | null>(null);

  function loadProjects() {
    return getProjects()
      .then((response) => {
        setProjects(response.data);
      })
      .catch((requestError: unknown) => {
        setError(errorMessage(requestError));
      });
  }

  useEffect(() => {
    setIsLoading(true);
    loadProjects().finally(() => {
      setIsLoading(false);
    });
  }, []);

  async function handleActivate(project: AdminProject) {
    setActionError(null);
    setSuccessMessage(null);
    setIsUpdatingId(project.id);

    try {
      const response = await updateProject(project.id, { publishStatus: "PUBLISHED" });
      setProjects((prev) =>
        prev.map((p) => (p.id === project.id ? response.data : p)),
      );
      setSuccessMessage(`Project "${project.name}" activated successfully.`);
    } catch (requestError) {
      setActionError(errorMessage(requestError));
    } finally {
      setIsUpdatingId(null);
    }
  }

  async function handleConfirmDeactivate() {
    if (!deactivatingProject) return;

    setActionError(null);
    setSuccessMessage(null);
    setIsUpdatingId(deactivatingProject.id);

    try {
      const response = await updateProject(deactivatingProject.id, { publishStatus: "DRAFT" });
      setProjects((prev) =>
        prev.map((p) => (p.id === deactivatingProject.id ? response.data : p)),
      );
      setSuccessMessage(`Project "${deactivatingProject.name}" deactivated.`);
      setDeactivatingProject(null);
    } catch (requestError) {
      setActionError(errorMessage(requestError));
    } finally {
      setIsUpdatingId(null);
    }
  }

  async function handleCopyFormLink(projectId: string, slug: string) {
    const shareUrl = `${window.location.origin}/f/${slug}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedProjectId(projectId);
      setTimeout(() => setCopiedProjectId((curr) => (curr === projectId ? null : curr)), 2000);
    } catch {
      setSuccessMessage(`Shareable form URL: ${shareUrl}`);
    }
  }

  async function handleGenerateForm(project: AdminProject) {
    setActionError(null);
    setSuccessMessage(null);
    setGeneratingFormId(project.id);
    try {
      const created = await createEnquiryForm({ projectId: project.id });
      const form = created.data;
      setProjects((prev) =>
        prev.map((p) =>
          p.id === project.id
            ? {
                ...p,
                enquiryForm: {
                  id: form.id,
                  slug: form.slug,
                  title: form.title,
                  subtitle: form.subtitle,
                  isActive: form.isActive,
                },
              }
            : p,
        ),
      );
      const shareUrl = `${window.location.origin}/f/${form.slug}`;
      try {
        await navigator.clipboard.writeText(shareUrl);
        setSuccessMessage(`Lead form generated and link copied: ${shareUrl}`);
      } catch {
        setSuccessMessage(`Lead form generated: ${shareUrl}`);
      }
    } catch (err) {
      setActionError(
        err instanceof AdminApiError ? err.message : "Unable to generate form link.",
      );
    } finally {
      setGeneratingFormId(null);
    }
  }

  return (
    <AdminLayout>
      <div className="admin-page-heading">
        <div>
          <h1>Projects</h1>
          <p>Manage the projects shown on the public site.</p>
        </div>
        <button className="admin-action admin-action--primary" type="button" onClick={onAdd}>Add Project</button>
      </div>

      {isLoading && <p>Loading projects...</p>}
      {error && <p role="alert">{error}</p>}
      {actionError && <div className="admin-alert admin-alert-error" role="alert" style={{ marginBottom: "1rem" }}>{actionError}</div>}
      {successMessage && <div className="admin-alert admin-alert-success" role="status" style={{ marginBottom: "1rem" }}>{successMessage}</div>}

      {!isLoading && !error && projects.length === 0 && (
        <section className="admin-card"><p>No projects found.</p></section>
      )}

      {!isLoading && !error && projects.length > 0 && (
        <div className="admin-project-list">
          {projects.map((project) => {
            const isActive = project.publishStatus === "PUBLISHED";
            const isParentAreaInactive = project.area?.publishStatus === "DRAFT";
            const isMutating = isUpdatingId === project.id;

            return (
              <article className="admin-project-card" key={project.id}>
                <div className="admin-project-card-main">
                  {/* Area A: Project Identity */}
                  <div className="admin-project-identity">
                    <div className="admin-project-title-row">
                      <h2>{project.name}</h2>
                      {isActive ? (
                        isParentAreaInactive ? (
                          <span className="admin-badge admin-badge--warning" title="Area is inactive; this project is currently not visible publicly.">
                            Active (Area Inactive)
                          </span>
                        ) : (
                          <span className="admin-badge admin-badge--active">Active</span>
                        )
                      ) : (
                        <span className="admin-badge admin-badge--inactive">Inactive</span>
                      )}
                      {project.featured && (
                        <span className="admin-badge admin-badge--featured">Featured</span>
                      )}
                    </div>
                    <p className="admin-project-meta-line">
                      {project.slug} · Area: <strong>{project.area.name}</strong> · Location: {project.locationName}
                    </p>
                  </div>

                  {/* Area B: Operational Status */}
                  <div className="admin-project-status-group">
                    <div className="admin-project-status-item">
                      <span className="admin-project-status-label">Lifecycle</span>
                      <strong className="admin-project-status-val">{formatLifecycleStatus(project.status)}</strong>
                    </div>
                    <div className="admin-project-status-item">
                      <span className="admin-project-status-label">Publication</span>
                      <strong
                        className="admin-project-status-val"
                        style={{ color: isActive ? "var(--admin-success-text, #18382E)" : "var(--admin-text-muted)" }}
                      >
                        {isActive ? "Active" : "Inactive"}
                      </strong>
                    </div>
                  </div>
                </div>

                {/* Area C: Actions */}
                <div className="admin-project-card-actions">
                  {isActive ? (
                    <button
                      type="button"
                      className="admin-action admin-action--secondary admin-action--danger"
                      onClick={() => setDeactivatingProject(project)}
                      disabled={isMutating}
                    >
                      {isMutating ? "Updating..." : "Deactivate"}
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="admin-action admin-action--secondary"
                      onClick={() => handleActivate(project)}
                      disabled={isMutating}
                    >
                      {isMutating ? "Updating..." : "Activate"}
                    </button>
                  )}

                  {project.enquiryForm ? (
                    <>
                      <button
                        type="button"
                        className="admin-action admin-action--secondary"
                        onClick={() => void handleCopyFormLink(project.id, project.enquiryForm!.slug)}
                      >
                        {copiedProjectId === project.id ? "Link Copied ✓" : "Copy Form Link"}
                      </button>
                      <a
                        className="admin-action admin-action--secondary"
                        href={`/f/${project.enquiryForm.slug}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Open Form
                      </a>
                    </>
                  ) : (
                    <button
                      type="button"
                      className="admin-action admin-action--secondary"
                      onClick={() => void handleGenerateForm(project)}
                      disabled={generatingFormId === project.id}
                    >
                      {generatingFormId === project.id ? "Generating..." : "Generate Form"}
                    </button>
                  )}

                  <Link className="admin-action admin-action--secondary" to={`/admin/projects/${project.id}`}>
                    Open Workspace
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {deactivatingProject && (
        <DeactivateProjectModal
          project={deactivatingProject}
          onClose={() => setDeactivatingProject(null)}
          onConfirm={handleConfirmDeactivate}
          isSubmitting={isUpdatingId === deactivatingProject.id}
          error={actionError}
        />
      )}
    </AdminLayout>
  );
}
