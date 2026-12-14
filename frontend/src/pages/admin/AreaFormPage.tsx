/*
 * PURPOSE:
 * Admin area create and edit form page.
 *
 * FLOW:
 * Admin Area Management Flow
 *
 * RESPONSIBILITY:
 * Manages the form lifecycle for creating a new area or editing an existing area,
 * including validation, slug conflict error handling, and publication status controls.
 */

import type { FormEvent } from "react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { AdminApiError } from "../../api/admin-client";
import {
  createArea,
  getArea,
  updateArea,
} from "../../api/admin-areas";
import { AdminLayout } from "../../components/admin/AdminLayout";
import { AreaMediaSection } from "../../components/admin/AreaMediaSection";
import type {
  AdminArea,
  AdminAreaInput,
  PublishStatus,
} from "../../types/admin-area";

type FormState = {
  name: string;
  slug: string;
  description: string;
  logoUrl: string;
  websiteUrl: string;
  publishStatus: PublishStatus;
};

const emptyForm: FormState = {
  name: "",
  slug: "",
  description: "",
  logoUrl: "",
  websiteUrl: "",
  publishStatus: "DRAFT",
};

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

function toForm(area: AdminArea): FormState {
  return {
    name: area.name,
    slug: area.slug,
    description: area.description ?? "",
    logoUrl: area.logoUrl ?? "",
    websiteUrl: area.websiteUrl ?? "",
    publishStatus: area.publishStatus,
  };
}

function cleanPayload(form: FormState): AdminAreaInput {
  const payload: AdminAreaInput = {
    name: form.name.trim(),
    slug: form.slug.trim(),
    publishStatus: form.publishStatus,
  };

  if (form.description.trim()) {
    payload.description = form.description.trim();
  }

  if (form.logoUrl.trim()) {
    payload.logoUrl = form.logoUrl.trim();
  }

  if (form.websiteUrl.trim()) {
    payload.websiteUrl = form.websiteUrl.trim();
  }

  return payload;
}

export function AreaFormPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const isEditing = Boolean(id);

  const [form, setForm] = useState<FormState>(emptyForm);
  const [isLoading, setIsLoading] = useState(isEditing);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) {
      setIsLoading(false);
      return;
    }

    let active = true;

    getArea(id)
      .then((response) => {
        if (active) {
          setForm(toForm(response.data));
        }
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(errorMessage(requestError));
        }
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [id]);

  function setField<K extends keyof FormState>(
    field: K,
    value: FormState[K],
  ) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError(null);

    const payload = cleanPayload(form);

    if (!payload.name || !payload.slug) {
      setError("Name and slug are required.");
      return;
    }

    setIsSubmitting(true);

    try {
      if (isEditing && id) {
        await updateArea(id, payload);
      } else {
        await createArea(payload);
      }

      navigate("/admin/areas", {
        replace: true,
      });
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isLoading) {
    return (
      <AdminLayout>
        <p>Loading area...</p>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="admin-top-bar">
        <Link className="admin-action admin-action--secondary" to="/admin/areas">
          ← Back to Areas
        </Link>
      </div>

      <h1>{isEditing ? "Edit Area" : "Add Area"}</h1>

      {error && <p role="alert">{error}</p>}

      <form
        className="admin-area-form"
        onSubmit={handleSubmit}
      >
        <label>
          Name
          <input
            required
            value={form.name}
            onChange={(event) =>
              setField("name", event.target.value)
            }
          />
        </label>

        <label>
          Slug
          <input
            required
            value={form.slug}
            onChange={(event) =>
              setField("slug", event.target.value)
            }
          />
        </label>

        <label>
          Description
          <textarea
            value={form.description}
            onChange={(event) =>
              setField("description", event.target.value)
            }
          />
        </label>

        <label>
          Logo URL
          <input
            type="url"
            value={form.logoUrl}
            onChange={(event) =>
              setField("logoUrl", event.target.value)
            }
          />
        </label>

        <label>
          Website URL
          <input
            type="url"
            value={form.websiteUrl}
            onChange={(event) =>
              setField("websiteUrl", event.target.value)
            }
          />
        </label>

        <label>
          Publication status
          <select
            value={form.publishStatus}
            onChange={(event) =>
              setField(
                "publishStatus",
                event.target.value as PublishStatus,
              )
            }
          >
            <option value="PUBLISHED">Active (Published)</option>
            <option value="DRAFT">Inactive (Hidden)</option>
          </select>
          <small>
            {form.publishStatus === "PUBLISHED"
              ? "Active and discoverable on the public website."
              : "Inactive and hidden from public website. Existing projects and data are preserved."}
          </small>
        </label>

        <button
          className="admin-action admin-action--primary"
          type="submit"
          disabled={isSubmitting}
        >
          {isSubmitting ? "Saving..." : "Save Area"}
        </button>
      </form>

      {isEditing && id && (
        <AreaMediaSection areaId={id} />
      )}
    </AdminLayout>
  );
}
