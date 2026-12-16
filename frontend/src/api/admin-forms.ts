import { adminRequest } from "./admin-client";
import type {
  AdminEnquiryFormCreateInput,
  AdminEnquiryFormResponse,
  AdminEnquiryFormsResponse,
  AdminEnquiryFormUpdateInput,
} from "../types/admin-form";

export function getEnquiryForms() {
  return adminRequest<AdminEnquiryFormsResponse>("/admin/forms");
}

export function createEnquiryForm(payload: AdminEnquiryFormCreateInput) {
  return adminRequest<AdminEnquiryFormResponse>("/admin/forms", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export function updateEnquiryForm(
  id: string,
  payload: AdminEnquiryFormUpdateInput,
) {
  return adminRequest<AdminEnquiryFormResponse>(`/admin/forms/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export function deleteEnquiryForm(id: string) {
  return adminRequest<{ data: { deleted: boolean; id: string } }>(
    `/admin/forms/${id}`,
    { method: "DELETE" },
  );
}
