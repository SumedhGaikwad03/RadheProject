import assert from "node:assert/strict";
import http from "node:http";
import test, { after, before, beforeEach, describe } from "node:test";
import jwt from "jsonwebtoken";
import app from "../app.js";
import {
  CACHE_POLICY_CATALOG,
  CACHE_POLICY_ERROR,
  CACHE_POLICY_NOT_FOUND,
  CACHE_POLICY_PRIVATE,
} from "../constants/cache.js";
import { clearPublicCache } from "../lib/public-cache.js";
import { adminRepository } from "../repositories/admin.repository.js";
import { contactRepository, DEFAULT_FIRM_CONTACT } from "../repositories/contact.repository.js";
import { enquiryFormRepository } from "../repositories/enquiry-form.repository.js";
import { leadRepository } from "../repositories/lead.repository.js";
import { projectRepository } from "../repositories/project.repository.js";

process.env.DATABASE_URL =
  process.env.DATABASE_URL || "postgresql://mock:mock@localhost:5432/mock";
process.env.JWT_SECRET =
  process.env.JWT_SECRET || "test-jwt-secret-key-32-chars-long";

describe("EnquiryForm 1-to-1 Generator & Lead Pipeline Tests", () => {
  let server: http.Server;
  let baseUrl: string;

  const validFounderId = "00000000-0000-0000-0000-000000000001";
  const validEmployeeId = "00000000-0000-0000-0000-000000000002";
  const projectId = "11111111-1111-1111-1111-111111111111";
  const areaId = "22222222-2222-2222-2222-222222222222";
  const formId = "33333333-3333-3333-3333-333333333333";

  const jwtSecret = process.env.JWT_SECRET!;
  const founderToken = jwt.sign(
    { sub: validFounderId, email: "founder@test.com" },
    jwtSecret,
    { algorithm: "HS256" },
  );
  const employeeToken = jwt.sign(
    { sub: validEmployeeId, email: "employee@test.com" },
    jwtSecret,
    { algorithm: "HS256" },
  );

  before(async () => {
    server = http.createServer(app);
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const address = server.address();
    if (!address || typeof address === "string") {
      throw new Error("Failed to bind test server");
    }
    baseUrl = `http://127.0.0.1:${address.port}`;
  });

  beforeEach(() => {
    clearPublicCache();
  });

  after(async () => {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve())),
    );
  });

  test("1. Non-founder employees cannot access /api/admin/forms (403)", async (t) => {
    t.mock.method(adminRepository, "findById", async () => ({
      id: validEmployeeId,
      email: "employee@test.com",
      role: "EMPLOYEE",
      isActive: true,
    }));

    const res = await fetch(`${baseUrl}/api/admin/forms`, {
      headers: { Authorization: `Bearer ${employeeToken}` },
    });
    assert.equal(res.status, 403);
    assert.equal(res.headers.get("cache-control"), CACHE_POLICY_PRIVATE);
  });

  test("2. POST /api/admin/forms enforces 1-to-1 per project (409 PROJECT_FORM_EXISTS)", async (t) => {
    t.mock.method(adminRepository, "findById", async () => ({
      id: validFounderId,
      email: "founder@test.com",
      role: "FOUNDER",
      isActive: true,
    }));
    t.mock.method(projectRepository, "findById", async () => ({
      id: projectId,
      areaId,
      area: { id: areaId, name: "North Zone", slug: "north-zone" },
      name: "Sample Residency",
      slug: "sample-residency",
    }));
    t.mock.method(enquiryFormRepository, "findByProjectId", async () => ({
      id: formId,
      projectId,
      slug: "sample-residency",
      title: "Sample Residency",
      subtitle: null,
      isActive: true,
      project: {
        id: projectId,
        name: "Sample Residency",
        slug: "sample-residency",
        locationName: "Central",
        locationSlug: "central",
        status: "ONGOING",
        publishStatus: "DRAFT",
        area: { id: areaId, name: "North Zone", slug: "north-zone" },
      },
      _count: { leads: 0 },
      createdAt: new Date(),
      updatedAt: new Date(),
    }));

    const res = await fetch(`${baseUrl}/api/admin/forms`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${founderToken}`,
      },
      body: JSON.stringify({ projectId }),
    });

    assert.equal(res.status, 409);
    const json = await res.json();
    assert.equal(json.error.code, "PROJECT_FORM_EXISTS");
  });

  test("3. POST /api/admin/forms creates form cleanly and derives project slug", async (t) => {
    t.mock.method(adminRepository, "findById", async () => ({
      id: validFounderId,
      email: "founder@test.com",
      role: "FOUNDER",
      isActive: true,
    }));
    t.mock.method(projectRepository, "findById", async () => ({
      id: projectId,
      areaId,
      area: { id: areaId, name: "North Zone", slug: "north-zone" },
      name: "Sample Residency",
      slug: "sample-residency",
    }));
    t.mock.method(enquiryFormRepository, "findByProjectId", async () => null);
    t.mock.method(enquiryFormRepository, "slugExists", async () => null);
    t.mock.method(
      enquiryFormRepository,
      "create",
      async (data: {
        projectId: string;
        slug: string;
        title: string;
        subtitle?: string | null;
      }) => ({
        id: formId,
      projectId: data.projectId,
      slug: data.slug,
      title: data.title,
      subtitle: data.subtitle ?? null,
      isActive: true,
      project: {
        id: projectId,
        name: "Sample Residency",
        slug: "sample-residency",
        locationName: "Central",
        locationSlug: "central",
        status: "ONGOING",
        publishStatus: "DRAFT",
        area: { id: areaId, name: "North Zone", slug: "north-zone" },
      },
      _count: { leads: 0 },
      createdAt: new Date(),
      updatedAt: new Date(),
    }));

    const res = await fetch(`${baseUrl}/api/admin/forms`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${founderToken}`,
      },
      body: JSON.stringify({ projectId }),
    });

    assert.equal(res.status, 201);
    const json = await res.json();
    assert.equal(json.data.slug, "sample-residency");
    assert.equal(json.data.title, "Sample Residency");
  });

  test("4. GET /api/forms/:slug returns active form with WhatsApp contact and CACHE_POLICY_CATALOG", async (t) => {
    t.mock.method(enquiryFormRepository, "findPublicBySlug", async () => ({
      id: formId,
      slug: "sample-residency",
      title: "Sample Residency",
      subtitle: "Get brochure and pricing",
      isActive: true,
      project: {
        id: projectId,
        name: "Sample Residency",
        slug: "sample-residency",
        locationName: "Central",
        locationSlug: "central",
        status: "ONGOING",
        publishStatus: "DRAFT",
        areaId,
        area: {
          id: areaId,
          name: "North Zone",
          slug: "north-zone",
          publishStatus: "DRAFT",
        },
        media: [],
      },
    }));
    t.mock.method(contactRepository, "findContact", async () => ({
      id: "default",
      ...DEFAULT_FIRM_CONTACT,
      createdAt: new Date(),
      updatedAt: new Date(),
    }));

    const res = await fetch(`${baseUrl}/api/forms/sample-residency`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("cache-control"), CACHE_POLICY_CATALOG);
    const json = await res.json();
    assert.equal(json.data.project.name, "Sample Residency");
    assert.equal(json.data.contact.whatsappUrl, DEFAULT_FIRM_CONTACT.whatsappUrl);
  });

  test("5. GET /api/forms/missing returns 404 with CACHE_POLICY_NOT_FOUND", async (t) => {
    t.mock.method(enquiryFormRepository, "findPublicBySlug", async () => null);
    t.mock.method(contactRepository, "findContact", async () => ({
      id: "default",
      ...DEFAULT_FIRM_CONTACT,
      createdAt: new Date(),
      updatedAt: new Date(),
    }));

    const res = await fetch(`${baseUrl}/api/forms/missing`);
    assert.equal(res.status, 404);
    assert.equal(res.headers.get("cache-control"), CACHE_POLICY_NOT_FOUND);
  });

  test("6. POST /api/forms/:slug/leads rejects paused form with 410 FORM_INACTIVE", async (t) => {
    t.mock.method(enquiryFormRepository, "findPublicBySlug", async () => ({
      id: formId,
      slug: "sample-residency",
      title: "Sample Residency",
      subtitle: null,
      isActive: false,
      project: {
        id: projectId,
        name: "Sample Residency",
        slug: "sample-residency",
        locationName: "Central",
        locationSlug: "central",
        status: "ONGOING",
        publishStatus: "PUBLISHED",
        areaId,
        area: { id: areaId, name: "North Zone", slug: "north-zone", publishStatus: "PUBLISHED" },
        media: [],
      },
    }));

    const res = await fetch(`${baseUrl}/api/forms/sample-residency/leads`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Visitor", phone: "9876543210" }),
    });

    assert.equal(res.status, 410);
    assert.equal(res.headers.get("cache-control"), CACHE_POLICY_ERROR);
    const json = await res.json();
    assert.equal(json.error.code, "FORM_INACTIVE");
  });

  test("7. POST /api/forms/:slug/leads submits authoritatively into Lead pipeline", async (t) => {
    t.mock.method(enquiryFormRepository, "findPublicBySlug", async () => ({
      id: formId,
      slug: "sample-residency",
      title: "Sample Residency",
      subtitle: null,
      isActive: true,
      project: {
        id: projectId,
        name: "Sample Residency",
        slug: "sample-residency",
        locationName: "Central",
        locationSlug: "central",
        status: "ONGOING",
        publishStatus: "DRAFT",
        areaId,
        area: { id: areaId, name: "North Zone", slug: "north-zone", publishStatus: "DRAFT" },
        media: [],
      },
    }));
    t.mock.method(projectRepository, "findById", async () => ({
      id: projectId,
      areaId,
    }));
    t.mock.method(adminRepository, "findFounder", async () => ({
      id: validFounderId,
      email: "founder@test.com",
      name: "Founder",
      role: "FOUNDER",
      isActive: true,
    }));

    let capturedLeadPayload: Record<string, unknown> | undefined;
    t.mock.method(
      leadRepository,
      "create",
      async (data: Record<string, unknown>) => {
        capturedLeadPayload = data;
        return {
          id: "lead-999",
          status: "NEW",
          createdAt: new Date(),
          project: { name: "Sample Residency" },
          configuration: null,
        };
      },
    );

    const res = await fetch(`${baseUrl}/api/forms/sample-residency/leads`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Asha Mehta",
        phone: "9876543210",
        message: "Budget: 1.5 Cr",
      }),
    });

    assert.equal(res.status, 201);
    assert.equal(res.headers.get("cache-control"), CACHE_POLICY_PRIVATE);
    const json = await res.json();
    assert.equal(json.data.id, "lead-999");
    assert.equal(json.data.projectName, "Sample Residency");
    assert.ok(capturedLeadPayload);
    assert.equal(capturedLeadPayload["projectId"], projectId);
    assert.equal(capturedLeadPayload["areaId"], areaId);
    assert.equal(capturedLeadPayload["formId"], formId);
    assert.equal(capturedLeadPayload["phone"], "+919876543210");
  });
});
