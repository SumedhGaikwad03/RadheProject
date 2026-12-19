import { API_BASE_URL } from "./config";

export type PublicFormData = {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  isActive: boolean;
  project: {
    id: string;
    name: string;
    slug: string;
    locationName: string;
    locationSlug: string;
    areaName: string;
    areaSlug: string;
    isPublicPageLive: boolean;
    heroImage: {
      url: string;
      thumbnailUrl: string | null;
      altText: string | null;
    } | null;
  } | null;
  contact: {
    siteName: string;
    phone: string;
    whatsappUrl: string;
  };
};

export type PublicFormLeadInput = {
  name: string;
  phone: string;
  email?: string;
  visitDate?: string;
  visitTime?: string;
  message?: string;
};

export type PublicFormLeadResult = {
  id: string;
  status: string;
  createdAt: string;
  projectName: string;
  formSlug: string;
};

export class PublicFormApiError extends Error {
  constructor(
    message: string,
    public readonly status: number | null,
    public readonly code?: string,
  ) {
    super(message);
    this.name = "PublicFormApiError";
  }
}

export async function getPublicForm(
  slug: string,
  signal?: AbortSignal,
): Promise<PublicFormData> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}/forms/${encodeURIComponent(slug)}`, {
      signal,
      cache: "no-cache",
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }
    throw new PublicFormApiError("Unable to load enquiry form", null);
  }

  let body: { data?: PublicFormData; error?: { code?: string; message?: string } };
  try {
    body = await response.json();
  } catch {
    throw new PublicFormApiError("Invalid response", response.status);
  }

  if (!response.ok || !body?.data) {
    throw new PublicFormApiError(
      body?.error?.message || "Enquiry form not found",
      response.status,
      body?.error?.code,
    );
  }

  return body.data;
}

export async function submitPublicFormLead(
  slug: string,
  input: PublicFormLeadInput,
): Promise<PublicFormLeadResult> {
  let response: Response;
  try {
    response = await fetch(
      `${API_BASE_URL}/forms/${encodeURIComponent(slug)}/leads`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      },
    );
  } catch {
    throw new PublicFormApiError("Unable to submit enquiry", null);
  }

  let body: { data?: PublicFormLeadResult; error?: { code?: string; message?: string } };
  try {
    body = await response.json();
  } catch {
    throw new PublicFormApiError("Invalid response", response.status);
  }

  if (!response.ok || !body?.data) {
    throw new PublicFormApiError(
      body?.error?.message || "Unable to submit enquiry",
      response.status,
      body?.error?.code,
    );
  }

  return body.data;
}
