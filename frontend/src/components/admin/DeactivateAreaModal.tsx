/*
 * PURPOSE:
 * Confirmation modal for deactivating an area.
 *
 * FLOW:
 * AreasPage / AreaFormPage -> DeactivateAreaModal -> updateArea API.
 *
 * RESPONSIBILITY:
 * Confirms that deactivating an area removes the area and its projects from public visibility
 * while preserving all existing projects and relational data in the database.
 */

import { useEffect } from "react";
import type { AdminArea } from "../../types/admin-area";

type DeactivateAreaModalProps = {
  area: AdminArea;
  onClose: () => void;
  onConfirm: () => void;
  isSubmitting: boolean;
  error: string | null;
};

export function DeactivateAreaModal({
  area,
  onClose,
  onConfirm,
  isSubmitting,
  error,
}: DeactivateAreaModalProps) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isSubmitting, onClose]);

  return (
    <div
      className="admin-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="deactivate-area-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      }}
    >
      <div className="admin-modal-content">
        <div className="admin-modal-header">
          <h2 id="deactivate-area-title">Deactivate this area?</h2>
          <button
            type="button"
            className="admin-modal-close-btn"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close dialog"
          >
            ✕
          </button>
        </div>

        <div className="admin-modal-body">
          {error && (
            <div className="admin-notification-feedback admin-notification-feedback--error" role="alert">
              {error}
            </div>
          )}

          <p className="admin-modal-text">
            Are you sure you want to deactivate <strong>{area.name}</strong>?
          </p>

          <div className="admin-warning-callout">
            <p>
              This will remove the area and its projects from public visibility. Existing projects and data will be preserved.
            </p>
          </div>

          <div className="admin-modal-actions">
            <button
              type="button"
              className="admin-action admin-action--secondary"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              type="button"
              className="admin-action admin-action--danger"
              onClick={onConfirm}
              disabled={isSubmitting}
            >
              {isSubmitting ? "Deactivating..." : "Deactivate Area"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
