/*
 * PURPOSE:
 * Admin areas list page.
 *
 * FLOW:
 * Admin Area Management Flow
 *
 * RESPONSIBILITY:
 * Fetches and renders the list of all areas (Draft and Published) for admin management,
 * and provides navigation to create a new area or edit an existing one.
 */

import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AdminApiError } from "../../api/admin-client";
import { getAreas, updateArea } from "../../api/admin-areas";
import { AdminLayout } from "../../components/admin/AdminLayout";
import { DeactivateAreaModal } from "../../components/admin/DeactivateAreaModal";
import type { AdminArea } from "../../types/admin-area";

export { AreaFormPage } from "./AreaFormPage";

function errorMessage(error: unknown) {
  if (!(error instanceof AdminApiError)) {
    return "Something went wrong. Please try again.";
  }

  if (error.status === 400) {
    return "Please check the area details and try again.";
  }

  if (error.status === 404) {
    return "Area not found.";
  }

  if (error.status === 409) {
    return "That area slug is already in use.";
  }

  if (error.status === null) {
    return "Unable to reach the server. Please try again.";
  }

  return "The server could not complete that request. Please try again.";
}

export function AreasPage() {
  const navigate = useNavigate();

  return (
    <AreaListPage
      onAdd={() => navigate("/admin/areas/new")}
    />
  );
}

function AreaListPage({
  onAdd,
}: {
  onAdd: () => void;
}) {
  const [areas, setAreas] = useState<AdminArea[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [deactivatingArea, setDeactivatingArea] = useState<AdminArea | null>(null);
  const [isUpdatingId, setIsUpdatingId] = useState<string | null>(null);

  function loadAreas() {
    return getAreas()
      .then((response) => {
        setAreas(response.data);
      })
      .catch((requestError: unknown) => {
        setError(errorMessage(requestError));
      });
  }

  useEffect(() => {
    setIsLoading(true);
    loadAreas().finally(() => {
      setIsLoading(false);
    });
  }, []);

  async function handleActivate(area: AdminArea) {
    setActionError(null);
    setSuccessMessage(null);
    setIsUpdatingId(area.id);

    try {
      const response = await updateArea(area.id, { publishStatus: "PUBLISHED" });
      setAreas((prev) =>
        prev.map((d) => (d.id === area.id ? response.data : d)),
      );
      setSuccessMessage(`Area "${area.name}" activated successfully.`);
    } catch (requestError) {
      setActionError(errorMessage(requestError));
    } finally {
      setIsUpdatingId(null);
    }
  }

  async function handleConfirmDeactivate() {
    if (!deactivatingArea) return;

    setActionError(null);
    setSuccessMessage(null);
    setIsUpdatingId(deactivatingArea.id);

    try {
      const response = await updateArea(deactivatingArea.id, { publishStatus: "DRAFT" });
      setAreas((prev) =>
        prev.map((d) => (d.id === deactivatingArea.id ? response.data : d)),
      );
      setSuccessMessage(`Area "${deactivatingArea.name}" deactivated.`);
      setDeactivatingArea(null);
    } catch (requestError) {
      setActionError(errorMessage(requestError));
    } finally {
      setIsUpdatingId(null);
    }
  }

  return (
    <AdminLayout>
      <div className="admin-page-heading">
        <div>
          <h1>Areas</h1>
          <p>
            Manage the areas shown on the public site.
          </p>
        </div>

        <button className="admin-action admin-action--primary" type="button" onClick={onAdd}>
          Add Area
        </button>
      </div>

      {isLoading && <p>Loading areas...</p>}

      {error && <p role="alert">{error}</p>}
      {actionError && <div className="admin-alert admin-alert-error" role="alert" style={{ marginBottom: "1rem" }}>{actionError}</div>}
      {successMessage && <div className="admin-alert admin-alert-success" role="status" style={{ marginBottom: "1rem" }}>{successMessage}</div>}

      {!isLoading &&
        !error &&
        areas.length === 0 && (
          <section className="admin-card">
            <p>No areas have been added yet.</p>
          </section>
        )}

      {!isLoading &&
        !error &&
        areas.length > 0 && (
          <div className="admin-card admin-area-list">
            {areas.map((area) => {
              const isActive = area.publishStatus === "PUBLISHED";
              const isMutating = isUpdatingId === area.id;

              return (
                <article
                  className="admin-area-row"
                  key={area.id}
                >
                  {area.logoUrl ? (
                    <img
                      src={area.logoUrl}
                      alt=""
                      className="admin-area-logo"
                    />
                  ) : (
                    <div className="admin-area-logo admin-area-logo-fallback">
                      {area.name
                        .charAt(0)
                        .toUpperCase()}
                    </div>
                  )}

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
                      <h2>{area.name}</h2>
                      <span className={`admin-badge ${isActive ? "admin-badge--active" : "admin-badge--inactive"}`}>
                        {isActive ? "Active" : "Inactive"}
                      </span>
                    </div>
                    <p style={{ margin: "0.2rem 0 0", fontSize: "0.85rem", color: "var(--admin-text-muted)" }}>
                      {area.slug} · Publication: {isActive ? "Active" : "Inactive"}
                    </p>
                  </div>

                  <div className="admin-area-actions" style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                    {isActive ? (
                      <button
                        type="button"
                        className="admin-action admin-action--secondary admin-action--danger"
                        onClick={() => setDeactivatingArea(area)}
                        disabled={isMutating}
                      >
                        {isMutating ? "Updating..." : "Deactivate"}
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="admin-action admin-action--secondary"
                        onClick={() => handleActivate(area)}
                        disabled={isMutating}
                      >
                        {isMutating ? "Updating..." : "Activate"}
                      </button>
                    )}

                    <Link
                      className="admin-action admin-action--secondary"
                      to={`/admin/areas/${area.id}`}
                    >
                      View / Edit
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}

      {deactivatingArea && (
        <DeactivateAreaModal
          area={deactivatingArea}
          onClose={() => setDeactivatingArea(null)}
          onConfirm={handleConfirmDeactivate}
          isSubmitting={isUpdatingId === deactivatingArea.id}
          error={actionError}
        />
      )}
    </AdminLayout>
  );
}
