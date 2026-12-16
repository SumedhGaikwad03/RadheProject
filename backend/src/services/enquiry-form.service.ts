/*
 * PURPOSE:
 * Application business logic for 1-to-1 Project Enquiry Forms.
 *
 * FLOW:
 * - Admin CRUD: Admin Enquiry Form Routes -> enquiry-form.service.ts -> enquiryFormRepository.
 * - Public Access: Public Form Routes -> public-cache -> enquiryFormRepository + contactRepository.
 * - Lead Capture: submitPublicEnquiryForm -> createLead() in lead.service.ts.
 *
 * RESPONSIBILITY:
 * Enforces 1-to-1 Project uniqueness, clean slug generation, cache invalidation,
 * paused-form protection, and server-authoritative project/area binding on submission.
 */

import { clearPublicCache, getOrSetPublicCache } from "../lib/public-cache.js";
import { contactRepository } from "../repositories/contact.repository.js";
import { enquiryFormRepository } from "../repositories/enquiry-form.repository.js";
import { projectRepository } from "../repositories/project.repository.js";
import { createLead } from "./lead.service.js";

export type CreateEnquiryFormInput = {
  projectId: string;
  title?: string;
  subtitle?: string | null;
  slug?: string;
  isActive?: boolean;
};

export type UpdateEnquiryFormInput = {
  title?: string;
  subtitle?: string | null;
  slug?: string;
  isActive?: boolean;
};

export type SubmitPublicEnquiryFormInput = {
  name: string;
  phone: string;
  email?: string;
  visitDate?: string;
  visitTime?: string;
  message?: string;
};

export class EnquiryFormServiceError extends Error {
  constructor(
    public readonly code:
      | "FORM_NOT_FOUND"
      | "FORM_SLUG_EXISTS"
      | "PROJECT_FORM_EXISTS"
      | "PROJECT_NOT_FOUND"
      | "FORM_INACTIVE",
    public readonly statusCode: 404 | 409 | 410,
    message: string,
  ) {
    super(message);
    this.name = "EnquiryFormServiceError";
  }
}

function isUniqueConstraintError(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "P2002"
  );
}

function toAdminForm(form: NonNullable<Awaited<ReturnType<typeof enquiryFormRepository.findById>>>) {
  return {
    id: form.id,
    projectId: form.projectId,
    slug: form.slug,
    title: form.title,
    subtitle: form.subtitle,
    isActive: form.isActive,
    leadCount: form._count.leads,
    project: form.project,
    createdAt: form.createdAt,
    updatedAt: form.updatedAt,
  };
}

async function resolveUniqueSlug(
  preferredSlug: string,
  areaSlug?: string,
): Promise<string> {
  if (!(await enquiryFormRepository.slugExists(preferredSlug))) {
    return preferredSlug;
  }

  if (areaSlug) {
    const areaCandidate = `${preferredSlug}-${areaSlug}`.slice(0, 120);
    if (!(await enquiryFormRepository.slugExists(areaCandidate))) {
      return areaCandidate;
    }
  }

  for (let counter = 2; counter <= 20; counter += 1) {
    const numberedCandidate = `${preferredSlug}-${counter}`.slice(0, 120);
    if (!(await enquiryFormRepository.slugExists(numberedCandidate))) {
      return numberedCandidate;
    }
  }

  return `${preferredSlug}-${Date.now().toString(36)}`.slice(0, 120);
}

function selectHeroImage(
  media: Array<{
    category: string;
    url: string;
    thumbnailUrl: string | null;
    altText: string | null;
    isPrimary: boolean;
  }>,
) {
  const hero =
    media.find((item) => item.category === "HERO") ??
    media.find((item) => item.category === "CARD") ??
    media.find((item) => item.isPrimary) ??
    media[0];

  return hero
    ? {
        url: hero.url,
        thumbnailUrl: hero.thumbnailUrl,
        altText: hero.altText,
      }
    : null;
}

export async function listEnquiryForms() {
  const forms = await enquiryFormRepository.findMany();
  return { data: forms.map(toAdminForm) };
}

export async function getEnquiryFormById(id: string) {
  const form = await enquiryFormRepository.findById(id);
  if (!form) {
    throw new EnquiryFormServiceError("FORM_NOT_FOUND", 404, "Enquiry form not found");
  }
  return { data: toAdminForm(form) };
}

export async function createEnquiryForm(input: CreateEnquiryFormInput) {
  const project = await projectRepository.findById(input.projectId);
  if (!project) {
    throw new EnquiryFormServiceError("PROJECT_NOT_FOUND", 404, "Project not found");
  }

  const existingProjectForm = await enquiryFormRepository.findByProjectId(input.projectId);
  if (existingProjectForm) {
    throw new EnquiryFormServiceError(
      "PROJECT_FORM_EXISTS",
      409,
      "A lead form already exists for this project",
    );
  }

  const title = input.title?.trim() || project.name;
  const slug = input.slug?.trim()
    ? input.slug.trim()
    : await resolveUniqueSlug(project.slug, project.area.slug);

  try {
    const created = await enquiryFormRepository.create({
      projectId: project.id,
      slug,
      title,
      subtitle: input.subtitle?.trim() || null,
      isActive: input.isActive ?? true,
    });
    clearPublicCache();
    return { data: toAdminForm(created) };
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new EnquiryFormServiceError(
        "FORM_SLUG_EXISTS",
        409,
        "Form slug is already in use",
      );
    }
    throw error;
  }
}

export async function updateEnquiryForm(id: string, input: UpdateEnquiryFormInput) {
  const existing = await enquiryFormRepository.findById(id);
  if (!existing) {
    throw new EnquiryFormServiceError("FORM_NOT_FOUND", 404, "Enquiry form not found");
  }

  try {
    const updated = await enquiryFormRepository.update(id, {
      ...(input.slug !== undefined ? { slug: input.slug.trim() } : {}),
      ...(input.title !== undefined ? { title: input.title.trim() } : {}),
      ...(input.subtitle !== undefined
        ? { subtitle: input.subtitle ? input.subtitle.trim() : null }
        : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
    });
    clearPublicCache();
    return { data: toAdminForm(updated) };
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new EnquiryFormServiceError(
        "FORM_SLUG_EXISTS",
        409,
        "Form slug is already in use",
      );
    }
    throw error;
  }
}

export async function deleteEnquiryForm(id: string) {
  const existing = await enquiryFormRepository.findById(id);
  if (!existing) {
    throw new EnquiryFormServiceError("FORM_NOT_FOUND", 404, "Enquiry form not found");
  }

  await enquiryFormRepository.delete(id);
  clearPublicCache();
  return { data: { deleted: true, id } };
}

export async function getPublicEnquiryForm(slug: string) {
  return getOrSetPublicCache(`form:public:${slug}`, async () => {
    const [form, contact] = await Promise.all([
      enquiryFormRepository.findPublicBySlug(slug),
      contactRepository.findContact(),
    ]);

    if (!form) {
      throw new EnquiryFormServiceError("FORM_NOT_FOUND", 404, "Enquiry form not found");
    }

    const siteName = process.env.SITE_NAME?.trim() || "Radhe";

    return {
      data: {
        id: form.id,
        slug: form.slug,
        title: form.title,
        subtitle: form.subtitle,
        isActive: form.isActive,
        project: form.isActive
          ? {
              id: form.project.id,
              name: form.project.name,
              slug: form.project.slug,
              locationName: form.project.locationName,
              locationSlug: form.project.locationSlug,
              areaName: form.project.area.name,
              areaSlug: form.project.area.slug,
              isPublicPageLive:
                form.project.publishStatus === "PUBLISHED" &&
                form.project.area.publishStatus === "PUBLISHED",
              heroImage: selectHeroImage(form.project.media),
            }
          : null,
        contact: {
          siteName,
          phone: contact.phone,
          whatsappUrl: contact.whatsappUrl,
        },
      },
    };
  });
}

export async function submitPublicEnquiryForm(
  slug: string,
  input: SubmitPublicEnquiryFormInput,
) {
  const form = await enquiryFormRepository.findPublicBySlug(slug);
  if (!form) {
    throw new EnquiryFormServiceError("FORM_NOT_FOUND", 404, "Enquiry form not found");
  }

  if (!form.isActive) {
    throw new EnquiryFormServiceError(
      "FORM_INACTIVE",
      410,
      "Enquiries for this link are currently paused",
    );
  }

  const result = await createLead({
    name: input.name,
    phone: input.phone,
    email: input.email,
    areaId: form.project.areaId,
    projectId: form.project.id,
    formId: form.id,
    visitDate: input.visitDate,
    visitTime: input.visitTime,
    message: input.message,
  });

  clearPublicCache();

  return {
    data: {
      ...result.data,
      projectName: form.project.name,
      formSlug: form.slug,
    },
  };
}
