import type { PublishStatus } from "./admin-area";
import type { ProjectStatus } from "./admin-project";

export type AdminEnquiryForm = {
  id: string;
  projectId: string;
  slug: string;
  title: string;
  subtitle: string | null;
  isActive: boolean;
  leadCount: number;
  project: {
    id: string;
    name: string;
    slug: string;
    locationName: string;
    locationSlug: string;
    status: ProjectStatus;
    publishStatus: PublishStatus;
    area: {
      id: string;
      name: string;
      slug: string;
    };
  };
  createdAt: string;
  updatedAt: string;
};

export type AdminEnquiryFormCreateInput = {
  projectId: string;
  title?: string;
  subtitle?: string | null;
  slug?: string;
  isActive?: boolean;
};

export type AdminEnquiryFormUpdateInput = {
  title?: string;
  subtitle?: string | null;
  slug?: string;
  isActive?: boolean;
};

export type AdminEnquiryFormResponse = { data: AdminEnquiryForm };
export type AdminEnquiryFormsResponse = { data: AdminEnquiryForm[] };
