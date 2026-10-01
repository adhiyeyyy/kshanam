import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { NextRequest } from "next/server.js";
mock.module("server-only", { namedExports: {} });
const { protectAdminRequest } = await import("./proxy.ts");
const { requireAdminSurface } = await import("./access.ts");

test("surface defaults closed, public routes remain available, admin needs no session", () => {
  const original = process.env.KSHANAM_SURFACE;
  try {
    for (const surface of [undefined, "public", "invalid", "admin"]) {
      if (surface === undefined) delete process.env.KSHANAM_SURFACE;
      else process.env.KSHANAM_SURFACE = surface;
      for (const path of ["/", "/templates", "/templates/ivory-botanical", "/invite/example", "/administrator"]) {
        assert.equal(protectAdminRequest(new NextRequest(`https://app.example${path}`)).status, 200);
      }
      for (const path of ["/admin", "/admin/", "/admin/invitations", "/admin/invitations/new", "/admin/invitations/id", "/admin/invitations/id/preview", "/admin/login"]) {
        const response = protectAdminRequest(new NextRequest(`https://app.example${path}?surface=admin`, {
          headers: { "x-kshanam-surface": "admin", cookie: "surface=admin" },
        }));
        assert.equal(response.status, surface === "admin" ? 200 : 404);
        assert.equal(response.headers.get("location"), null);
        assert.match(response.headers.get("cache-control")!, /private, no-store/);
      }
      if (surface === "admin") assert.doesNotThrow(requireAdminSurface);
      else assert.throws(requireAdminSurface, (error: unknown) => error instanceof Error && "digest" in error && error.digest === "NEXT_HTTP_ERROR_FALLBACK;404");
    }
  } finally {
    if (original === undefined) delete process.env.KSHANAM_SURFACE;
    else process.env.KSHANAM_SURFACE = original;
  }
});
