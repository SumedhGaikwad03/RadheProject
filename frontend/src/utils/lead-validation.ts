/*
 * PURPOSE:
 * Shared validation, IST date helper, error formatting, and WhatsApp URL builders for public lead capture.
 *
 * FLOW:
 * Public Enquiry Forms & Modals -> lead-validation utilities -> POST /api/leads.
 *
 * RESPONSIBILITY:
 * Enforces consistent client-side validation matching backend rules and produces clear,
 * actionable user feedback instead of generic failure messages.
 */

export function getTodayISTDateString(): string {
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

export function normalizeIndianMobile(raw: string): string | null {
  const cleaned = raw.trim().replace(/[\s\-().]/g, "");
  const match = cleaned.match(/^(?:\+?91|0)?([6-9]\d{9})$/);
  return match ? `+91${match[1]}` : null;
}

export function isValidEmailAddress(raw: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw.trim());
}

export function validateLeadContactFields(input: {
  name: string;
  phone: string;
  email?: string;
}): string | null {
  if (!input.name.trim()) {
    return "Please enter your full name.";
  }

  if (!input.phone.trim()) {
    return "Please enter your mobile number.";
  }

  if (!normalizeIndianMobile(input.phone)) {
    return "Please enter a valid 10-digit Indian mobile number (e.g. +91 98765 43210).";
  }

  if (input.email && input.email.trim() && !isValidEmailAddress(input.email)) {
    return "Please enter a valid email address.";
  }

  return null;
}

export function buildWhatsAppUrl(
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
      // Fallback to phone number below
    }
  }

  const normalizedPhone = phone ? normalizeIndianMobile(phone) : null;
  const digits = (normalizedPhone || phone || "").replace(/[^0-9]/g, "");
  if (digits) {
    return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
  }

  return null;
}
