import { API_BASE_URL } from "./config";

export type CreateLeadPayload = {
  name: string;
  phone: string;
  email?: string;
  areaId?: string;
  projectId?: string;
  configurationId?: string;
  message?: string;
  visitDate?: string;
  visitTime?: string;
};

export class LeadApiError extends Error {
  constructor(
    message: string,
    public readonly status: number | null = null,
    public readonly code?: string,
  ) {
    super(message);
    this.name = "LeadApiError";
  }
}

export async function createLead(payload: CreateLeadPayload) {
  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}/leads`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new LeadApiError(
      "Unable to reach the server. Please check your connection and try again.",
      null,
    );
  }

  if (!response.ok) {
    let message =
      response.status === 429
        ? "Too many enquiry attempts. Please wait a few minutes and try again."
        : response.status === 400
          ? "Please enter a valid name and 10-digit Indian mobile number."
          : "We could not submit your enquiry right now. Please try again.";
    let code: string | undefined;

    try {
      const body = (await response.json()) as {
        error?: { code?: string; message?: string };
      };
      if (body?.error?.code) {
        code = body.error.code;
      }
      if (body?.error?.message && response.status < 500) {
        message = body.error.message;
      }
    } catch {
      // Fall back to status-derived message
    }

    throw new LeadApiError(message, response.status, code);
  }
}
