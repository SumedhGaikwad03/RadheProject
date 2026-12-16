import assert from "node:assert/strict";
import test from "node:test";
import type { NextFunction, Request, Response } from "express";
import { validateMediaUpload, validateMediaUrlCreation } from "./media.validator.js";
import { validatePushSubscription } from "./push-subscription.validator.js";

function runMiddleware(
  middleware: (req: Request, res: Response, next: NextFunction) => void,
  reqOverrides: Partial<Request>,
): Promise<unknown> {
  return new Promise((resolve) => {
    const req = reqOverrides as Request;
    const res = {} as Response;
    middleware(req, res, (err?: unknown) => resolve(err ?? null));
  });
}

test("validateMediaUrlCreation rejects dangerous URI schemes and accepts https URLs", async () => {
  const baseBody = {
    context: "HOME",
    type: "VIDEO",
    category: "HERO",
  };

  const jsErr = await runMiddleware(validateMediaUrlCreation, {
    body: { ...baseBody, url: "javascript:alert(1)" },
  });
  assert.ok(jsErr && typeof jsErr === "object" && "code" in jsErr);

  const dataErr = await runMiddleware(validateMediaUrlCreation, {
    body: { ...baseBody, url: "data:text/html,<script>alert(1)</script>" },
  });
  assert.ok(dataErr && typeof dataErr === "object" && "code" in dataErr);

  const okErr = await runMiddleware(validateMediaUrlCreation, {
    body: { ...baseBody, url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" },
  });
  assert.equal(okErr, null);
});

test("validateMediaUpload rejects SVG and HTML MIME types while allowing safe assets", async () => {
  const svgErr = await runMiddleware(validateMediaUpload, {
    body: { context: "HOME", type: "IMAGE", category: "HERO" },
    file: { mimetype: "image/svg+xml" } as Express.Multer.File,
  });
  assert.ok(svgErr && typeof svgErr === "object" && "code" in svgErr);

  const htmlErr = await runMiddleware(validateMediaUpload, {
    body: { context: "HOME", type: "DOCUMENT", category: "CARD" },
    file: { mimetype: "text/html" } as Express.Multer.File,
  });
  assert.ok(htmlErr && typeof htmlErr === "object" && "code" in htmlErr);

  const pngErr = await runMiddleware(validateMediaUpload, {
    body: { context: "HOME", type: "IMAGE", category: "HERO" },
    file: { mimetype: "image/png" } as Express.Multer.File,
  });
  assert.equal(pngErr, null);

  const pdfErr = await runMiddleware(validateMediaUpload, {
    body: { context: "HOME", type: "DOCUMENT", category: "CARD" },
    file: { mimetype: "application/pdf" } as Express.Multer.File,
  });
  assert.equal(pdfErr, null);
});

test("validatePushSubscription enforces HTTPS public endpoints", async () => {
  const keys = { p256dh: "key123", auth: "auth123" };

  const httpErr = await runMiddleware(validatePushSubscription, {
    body: { endpoint: "http://fcm.googleapis.com/fcm/send/abc", keys },
  });
  assert.ok(httpErr);

  const loopbackErr = await runMiddleware(validatePushSubscription, {
    body: { endpoint: "https://127.0.0.1/internal", keys },
  });
  assert.ok(loopbackErr);

  const localhostErr = await runMiddleware(validatePushSubscription, {
    body: { endpoint: "https://localhost:8443/hook", keys },
  });
  assert.ok(localhostErr);

  const okErr = await runMiddleware(validatePushSubscription, {
    body: { endpoint: "https://fcm.googleapis.com/fcm/send/abc", keys },
  });
  assert.equal(okErr, null);
});
