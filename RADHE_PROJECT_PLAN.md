# Radhe Project — Rough Adaptation Plan

> **Status:** Draft / Rough Plan (no code changes made yet)  
> **Purpose:** Adapt this cloned codebase into a lean, first-contact gateway platform for the **Radhe** client—focused on location-based project discovery, enquiry handling, WhatsApp API integration, and the existing lead pipeline.

---

## 1. Product Goal & Scope

This repository will serve as a **lighter, gateway-to-first-contact** version of the original platform rather than a full-featured portal.

**Primary capabilities:**
1. **Location-segregated project discovery** — Organize and present projects by **location** instead of by developer.
2. **Enquiry form handling + WhatsApp API** — Capture public enquiries cleanly and connect visitors/leads into an automated **WhatsApp API** first-contact flow (alongside direct WhatsApp handoff).
3. **Existing Lead Pipeline** — Reuse the proven public lead capture → admin triage/status pipeline (`NEW` → `IN_PROGRESS` → `DONE`) and Web Push notifications.

---

## 2. What We Already Have (Reuse & Adapt)

1. **PostgreSQL + Prisma 7 Schema (`backend/prisma/schema.prisma`)**
   - `Project`, `Configuration`, `ProjectHighlight`, `ProjectAmenity`, `Media`, `Lead`, `Admin`, `PushSubscription`, `FirmContact`, and `FirmProfile` already exist.
   - `Project` already stores `locationName` and `locationSlug`, giving us a foundation for location-based grouping.
2. **Lead Pipeline (`backend/src/routes/public/lead.routes.ts`, `backend/src/routes/admin/lead.routes.ts`, `backend/src/services/lead.service.ts`)**
   - Rate-limited public submission (`POST /api/leads`) with validation and admin management (`LeadsPage.tsx`, `LeadDetailPage.tsx`, `LeadFormPage.tsx`).
   - Web Push notifications (`PushSubscription`, `notification.service.ts`) via VAPID keys.
3. **Public Site & Media System (`site.service.ts`, `admin/media.routes.ts`)**
   - Cloudinary-backed media uploads and `FirmContact` / `FirmProfile` management.

### Baseline Cleanup Steps on This Cloned Repo
1. **Replace hardcoded branding & client data** (`"Virtual Reality"`, `virtual2reality.in`, `"Dipankar Jagtap"`, Pune-specific copy/URLs, Render/Vercel service URLs) across:
   - `backend/prisma/schema.prisma` defaults (`FirmContact`, `FirmProfile`)
   - `backend/prisma/seed.ts`
   - `backend/src/app.ts` (CORS allowed origins), `backend/src/lib/env.ts`, `backend/src/repositories/contact.repository.ts`, `backend/src/repositories/firm-profile.repository.ts`, `backend/src/services/notification.service.ts`
   - `frontend/index.html`, `frontend/src/**`, `frontend/public/**` (and legacy static HTML files if removed/updated)
   - `vercel.json` and `frontend/vercel.json`
2. **Reset all existing database data & re-seed**
   - Wipe old client records and seed only the new client's admin account, `FirmContact`, `FirmProfile`, locations, projects, and media.
3. **Convert Developer Section → Location Section**
   - Replace `ExploreDevelopers` (`frontend/src/components/home/ExploreDevelopers.tsx`) and `DeveloperPage` (`frontend/src/pages/DeveloperPage.tsx`) with location-grouped project sections and location routes/endpoints while keeping `Project` → `Configuration` → `Lead` flows intact.
   - *(Open architectural choice for review before coding: whether to replace/repurpose the `Developer` relation or keep `Developer` optional/hidden in the DB while driving public routes and homepage cards from `Project.locationSlug` / a `Location` entity.)*

---

## 3. What to Add / Enhance

1. **WhatsApp API Integration (New Backend Adapter)**
   - Currently the app only uses static `whatsappUrl` / `wa.me` links (`FirmContact.whatsappUrl`, `ContactPage.tsx`, `LeadActions.tsx`).
   - Add an isolated WhatsApp API adapter (e.g., Meta WhatsApp Cloud API or chosen BSP) to:
     - Trigger an instant WhatsApp first-contact acknowledgment / template message or admin alert when a lead submits the enquiry form.
     - Optionally handle incoming webhook events into the lead pipeline if needed.
   - Keep `whatsappUrl` click-to-chat as a direct fallback on public contact CTAs.
2. **Location-First Navigation & Filtering**
   - Homepage location cards/sections linking to projects filtered by location.
   - Admin ability to manage/assign project locations cleanly without requiring a developer-centric workflow.

---

## 4. What We Do NOT Want (Strip & Simplify)

Keep the codebase lean by removing unnecessary modules and complexity:

1. **No Rentals**
   - Remove `RentalEnquiry`, `RentalProperty`, `RentalEnquiryStatus`, `RentalPropertyStatus` from `schema.prisma`.
   - Remove `backend/src/routes/public/rental.routes.ts`, `backend/src/routes/admin/rental.routes.ts`, `backend/src/services/rental.service.ts`.
   - Remove `RentalsPage.tsx`, `RentalEnquiriesPage.tsx`, `RentalEnquiryDetailPage.tsx`, `RentalAvailablePage.tsx`, `RentalAvailableDetailPage.tsx`, and `frontend/src/components/rentals/`.
2. **No Landlord / Supply / Importer / Extra Promo Modules**
   - Remove `ListPropertyPage.tsx` (`/rentals/list-property` landlord supply submission) and `RentalPropertyForm.tsx`.
   - Remove `backend/src/routes/admin/import.routes.ts`, `backend/src/services/import/`, and `ImportPage.tsx`.
   - Remove `ExclusiveInterviewSection.tsx`, `frontend/src/config/featured-interview.ts`, and extra promotional bloat (`TrustStatisticsStrip.tsx`, `AdvisoryPopupModal.tsx`, `SearchAssistant` / `Tara` if not required).
3. **No Role-Based Access Control (RBAC) or Employee Tracking**
   - Remove `AdminRole` (`FOUNDER` vs `EMPLOYEE`) restrictions (`FounderRoute`, `requireFounderAuthentication`), multi-admin account management (`AdminAccountsPage.tsx`, `CreateAdminPage.tsx`), lead owner reassignment (`ownerId`, `ReassignLeadOwnerModal.tsx`), and admin GPS location tracking (`admin/location.routes.ts`, `AdminLocationsPage.tsx`, `LocationPermissionModal.tsx`).
   - Use a single straightforward authenticated admin model.
4. **No SEO Pre-Renderer & Extra Overhead**
   - Remove `backend/src/routes/public/seo.routes.ts`, `backend/src/services/seo/seo-renderer.service.ts`, `/seo/*` rewrites, and crawler HTML pre-rendering in `vercel.json` / `frontend/vercel.json`.
   - Keep routing as a simple Vite/React SPA + `/api/*` backend proxy.
   - Remove unused legacy HTML files under `frontend/public/` (`about.html`, `enquiry.html`, `footer.html`, `privacy.html`, `terms.html`, `thankyou.html`) if not used by the SPA.
5. **No Visit Modal / Visit Scheduling**
   - Remove `VisitModal.tsx`, `CancelVisitModal.tsx`, `VisitsPage.tsx`, and `backend/src/routes/admin/visit.routes.ts`.
   - Strip visit-scheduling UI and `visitDate` / `visitTime` workflows from the lead dashboard (`AdminDashboardPage.tsx`, `LeadsPage.tsx`, `LeadDetailPage.tsx`).

---

## 5. Third-Party Providers & Infrastructure Setup

| Provider / Key | Role | Environment Variables / Config |
| --- | --- | --- |
| **PostgreSQL** | Primary database (Neon / Render / Supabase) | `DATABASE_URL` |
| **Cloudinary** | Image, brochure & video media storage | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` |
| **Render** | Node.js / Express backend hosting | `PORT`, `NODE_ENV`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `ALLOWED_ORIGINS`, `TRUST_PROXY` |
| **Vercel** | React frontend SPA hosting & `/api/*` rewrite | `VITE_API_BASE_URL`, `vercel.json` / `frontend/vercel.json` |
| **VAPID Keys** | Admin Web Push lead notifications (`npx web-push generate-vapid-keys`) | `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `VITE_VAPID_PUBLIC_KEY` |
| **WhatsApp API** | Automated first-contact enquiry messaging | Provider API key / token, Phone Number ID, template & webhook config (TBD) |

---

## 6. Client Intake Checklist (Ask Before Implementation)

Before customizing and deploying for the new client, collect:

1. **Domain Details**
   - Primary custom domain (and `www` / preview domains) for Vercel, CORS `ALLOWED_ORIGINS`, and `VAPID_SUBJECT`.
2. **Firm Information**
   - Brand / firm name, tagline, short description, and logo file.
   - Contact person name, phone number, email address, office address, Google Maps link, and WhatsApp Business number / API account details.
3. **Catalog & Lead Pipeline Confirmation**
   - Initial list of **locations** to display and segregate projects under.
   - Confirmation that only the **enquiry → lead pipeline + WhatsApp API** flow is needed (with exact fields expected on the enquiry form and WhatsApp message behavior).
