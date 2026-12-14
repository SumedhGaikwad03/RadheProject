/*
 * PURPOSE:
 * Admin Developer Media management section component.
 *
 * FLOW:
 * Admin Developer Management Flow: DeveloperFormPage -> DeveloperMediaSection -> admin-media API.
 *
 * RESPONSIBILITY:
 * Provides managed admin upload and preview UI for the two dedicated developer media slots:
 * 1. Brand Banner (DEVELOPER_BANNER)
 * 2. Developer Hero (DEVELOPER_HERO)
 * Reuses existing POST /api/admin/media, getDeveloperMedia, and updateMedia APIs.
 */

import { FormEvent, useEffect, useState } from "react";
import {
  deleteMedia,
  getDeveloperMedia,
  updateMedia,
  uploadMedia,
} from "../../api/admin-media";
import { DeleteMediaModal } from "./DeleteMediaModal";
import type { AdminMedia } from "../../types/admin-media";

type DeveloperMediaSectionProps = {
  developerId: string;
};

export function DeveloperMediaSection({ developerId }: DeveloperMediaSectionProps) {
  const [mediaList, setMediaList] = useState<AdminMedia[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [isUploadingBanner, setIsUploadingBanner] = useState(false);

  const [heroFile, setHeroFile] = useState<File | null>(null);
  const [isUploadingHero, setIsUploadingHero] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [itemToDelete, setItemToDelete] = useState<AdminMedia | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const loadMedia = async () => {
    try {
      const response = await getDeveloperMedia(developerId);
      setMediaList(response.data);
    } catch {
      setError("Failed to load area media.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadMedia();
  }, [developerId]);

  const activeBanner = mediaList.find(
    (m) => m.category === "DEVELOPER_BANNER" && m.isActive,
  );
  const activeHero = mediaList.find(
    (m) => m.category === "DEVELOPER_HERO" && m.isActive,
  );

  async function handleBannerUpload(e: FormEvent) {
    e.preventDefault();
    if (!bannerFile) return;

    setError(null);
    setSuccess(null);
    setIsUploadingBanner(true);

    try {
      await uploadMedia({
        file: bannerFile,
        context: "DEVELOPER",
        developerId,
        type: "IMAGE",
        category: "DEVELOPER_BANNER",
      });

      setBannerFile(null);
      setSuccess("Area banner uploaded successfully.");
      await loadMedia();
    } catch {
      setError("Failed to upload area banner. Please try again.");
    } finally {
      setIsUploadingBanner(false);
    }
  }

  async function handleHeroUpload(e: FormEvent) {
    e.preventDefault();
    if (!heroFile) return;

    setError(null);
    setSuccess(null);
    setIsUploadingHero(true);

    try {
      await uploadMedia({
        file: heroFile,
        context: "DEVELOPER",
        developerId,
        type: "IMAGE",
        category: "DEVELOPER_HERO",
      });

      setHeroFile(null);
      setSuccess("Area hero image uploaded successfully.");
      await loadMedia();
    } catch {
      setError("Failed to upload area hero. Please try again.");
    } finally {
      setIsUploadingHero(false);
    }
  }

  async function handleConfirmDelete() {
    if (!itemToDelete) return;

    try {
      setIsDeleting(true);
      setDeleteError(null);

      await deleteMedia(itemToDelete.id);
      setSuccess("Media asset deleted.");
      setItemToDelete(null);
      await loadMedia();
    } catch (err: any) {
      if (err?.status === 404) {
        setItemToDelete(null);
        await loadMedia();
      } else {
        setDeleteError(err?.message || "Failed to delete media asset. Please try again.");
      }
    } finally {
      setIsDeleting(false);
    }
  }

  if (isLoading) {
    return <p>Loading area media...</p>;
  }

  return (
    <section className="admin-developer-media-section">
      <div className="admin-section-heading">
        <h2>Area Media</h2>
        <p>Manage the banner and atmospheric hero imagery for this area's page.</p>
      </div>

      {error && <div className="admin-alert admin-alert-error" role="alert">{error}</div>}
      {success && <div className="admin-alert admin-alert-success" role="status">{success}</div>}

      <div className="admin-developer-media-grid">
        {/* SLOT 1: BRAND BANNER */}
        <div className="admin-media-slot-card">
          <div className="slot-header">
            <h3>Area Banner</h3>
            <p>Wide area banner used at the top of the public Area Page.</p>
          </div>

          {activeBanner ? (
            <div className="slot-preview-container">
              <div className="preview-image-wrapper banner-preview">
                <img src={activeBanner.url} alt={activeBanner.altText || "Area Banner"} />
              </div>
              <div className="slot-actions">
                <button
                  type="button"
                  className="admin-action admin-action--danger"
                  onClick={() => {
                    setDeleteError(null);
                    setItemToDelete(activeBanner);
                  }}
                >
                  Delete Banner
                </button>
              </div>
            </div>
          ) : (
            <div className="slot-empty-state">
              <p className="empty-state-text">No area banner uploaded yet.</p>
            </div>
          )}

          <form onSubmit={handleBannerUpload} className="slot-upload-form">
            <label className="form-label">
              <span>{activeBanner ? "Replace Area Banner" : "Upload Area Banner"}</span>
              <input
                type="file"
                accept="image/*"
                required
                onChange={(e) => setBannerFile(e.target.files?.[0] || null)}
                className="file-input"
              />
            </label>
            <button
              type="submit"
              disabled={!bannerFile || isUploadingBanner}
              className="admin-action admin-action--primary"
            >
              {isUploadingBanner ? "Uploading..." : activeBanner ? "Replace Banner" : "Upload Banner"}
            </button>
          </form>
        </div>

        {/* SLOT 2: DEVELOPER HERO */}
        <div className="admin-media-slot-card">
          <div className="slot-header">
            <h3>Area Hero</h3>
            <p>Large atmospheric hero photography used as the primary background for the Area Page.</p>
          </div>

          {activeHero ? (
            <div className="slot-preview-container">
              <div className="preview-image-wrapper hero-preview">
                <img src={activeHero.url} alt={activeHero.altText || "Area Hero"} />
              </div>
              <div className="slot-actions">
                <button
                  type="button"
                  className="admin-action admin-action--danger"
                  onClick={() => {
                    setDeleteError(null);
                    setItemToDelete(activeHero);
                  }}
                >
                  Delete Hero
                </button>
              </div>
            </div>
          ) : (
            <div className="slot-empty-state">
              <p className="empty-state-text">No area hero image uploaded yet.</p>
            </div>
          )}

          <form onSubmit={handleHeroUpload} className="slot-upload-form">
            <label className="form-label">
              <span>{activeHero ? "Replace Area Hero" : "Upload Area Hero"}</span>
              <input
                type="file"
                accept="image/*"
                required
                onChange={(e) => setHeroFile(e.target.files?.[0] || null)}
                className="file-input"
              />
            </label>
            <button
              type="submit"
              disabled={!heroFile || isUploadingHero}
              className="admin-action admin-action--primary"
            >
              {isUploadingHero ? "Uploading..." : activeHero ? "Replace Hero" : "Upload Hero"}
            </button>
          </form>
        </div>
      </div>

      <DeleteMediaModal
        media={itemToDelete}
        isDeleting={isDeleting}
        errorMessage={deleteError}
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          if (!isDeleting) {
            setItemToDelete(null);
            setDeleteError(null);
          }
        }}
      />
    </section>
  );
}
