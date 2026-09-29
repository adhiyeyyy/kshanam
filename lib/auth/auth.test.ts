import assert from "node:assert/strict";
import { test } from "node:test";
import { NextRequest } from "next/server.js";
import { approvedProfile, credentialsFrom, loginAdmin, resolveAdmin, terminateSession, type AuthApi } from "./session.ts";
import { protectAdminRequest } from "./proxy.ts";

const userId = "00000000-0000-4000-8000-000000000001";
const admin = { id: userId, displayName: "Test administrator" };

function fakeAuth(authenticated = true) {
  const state = { signedOut: false, loginCalls: 0 };
  const auth: AuthApi = {
    async getUser() { return { data: { user: authenticated ? { id: userId } : null }, error: null }; },
    async signInWithPassword() { state.loginCalls++; return { error: null }; },
    async signOut(options) {
      assert.equal(options.scope, "local");
      state.signedOut = true;
      return { error: null };
    },
  };
  return { auth, state };
}

test("membership requires exact verified identity, active flag and admin role", async () => {
  const profile = { id: userId, display_name: admin.displayName, active: true, role: "admin" };
  assert.deepEqual(approvedProfile(profile, userId), admin);
  for (const value of [null, {}, { ...profile, active: false }, { ...profile, role: "operator" }, { ...profile, id: "other" }]) {
    assert.equal(approvedProfile(value, userId), null);
  }
  let lookups = 0;
  const lookup = async () => { lookups++; return admin; };
  assert.equal(await resolveAdmin(fakeAuth(false).auth, lookup), null);
  assert.equal(lookups, 0);
  assert.deepEqual(await resolveAdmin(fakeAuth().auth, lookup), admin);
  assert.equal(await resolveAdmin(fakeAuth().auth, async () => null), null);
  assert.equal(await resolveAdmin(fakeAuth().auth, async () => { throw new Error("provider offline"); }), null);
  const invalid = fakeAuth().auth;
  invalid.getUser = async () => ({ data: { user: { id: userId } }, error: new Error("expired or invalid") });
  assert.equal(await resolveAdmin(invalid, lookup), null);
});

test("login verifies membership after credentials and revokes denied sessions", async () => {
  const accepted = fakeAuth();
  assert.equal(await loginAdmin(accepted.auth, async () => admin, "unit@example.invalid", "test-input"), true);
  assert.equal(accepted.state.signedOut, false);
  const denied = fakeAuth();
  assert.equal(await loginAdmin(denied.auth, async () => null, "unit@example.invalid", "test-input"), false);
  assert.equal(denied.state.signedOut, true);
  const failed = fakeAuth();
  failed.auth.signInWithPassword = async () => ({ error: new Error("invalid credentials") });
  assert.equal(await loginAdmin(failed.auth, async () => { throw new Error("must not query profile"); }, "unit@example.invalid", "test-input"), false);
  assert.equal(failed.state.signedOut, true);
  await terminateSession(accepted.auth);
  assert.equal(accepted.state.signedOut, true);
});

test("credential validation bounds input and does not accept a role from the form", () => {
  const form = new FormData();
  assert.equal(credentialsFrom(form), null);
  form.set("email", " unit@example.invalid ");
  form.set("password", " test-input ");
  form.set("role", "admin");
  assert.deepEqual(credentialsFrom(form), { email: "unit@example.invalid", password: " test-input " });
  form.set("password", "x".repeat(1025));
  assert.equal(credentialsFrom(form), null);
});

test("Proxy protects existing/future admin routes; public/login paths require no configuration", async () => {
  let calls = 0;
  const dependencies = { createAuth: () => { calls++; return fakeAuth(false).auth; }, lookup: async () => null };
  for (const path of ["/", "/templates", "/invite/example", "/admin/login", "/admin/login/"]) {
    const response = await protectAdminRequest(new NextRequest(`https://app.example${path}`), dependencies);
    assert.equal(response.status, 200);
  }
  assert.equal(calls, 0);
  for (const path of ["/admin", "/admin/invitations", "/admin/invitations/new", "/admin/invitations/id", "/admin/invitations/id/preview", "/admin/templates", "/admin/future", "/admin/login/nested"]) {
    const response = await protectAdminRequest(new NextRequest(`https://app.example${path}?next=https://evil.example`), dependencies);
    assert.equal(response.status, 303);
    assert.equal(response.headers.get("location"), "https://app.example/admin/login");
    assert.match(response.headers.get("cache-control") ?? "", /no-store/);
  }
  const unavailable = await protectAdminRequest(new NextRequest("https://app.example/admin"), {
    createAuth: () => { throw new Error("missing configuration"); }, lookup: async () => admin,
  });
  assert.equal(unavailable.status, 303);
});

test("Proxy forwards refreshed cookies on both request and response; denial clears cookies even during outages", async () => {
  const request = new NextRequest("https://app.example/admin", { headers: { cookie: "sb-test-auth-token.0=expired" } });
  const accepted = await protectAdminRequest(request, {
    createAuth(cookies) {
      const { auth } = fakeAuth();
      auth.getUser = async () => {
        await cookies.setAll?.([{ name: "sb-test-auth-token.0", value: "refreshed-test-value", options: { path: "/" } }], { "Cache-Control": "private, no-store" });
        return { data: { user: { id: userId } }, error: null };
      };
      return auth;
    }, lookup: async () => admin,
  });
  assert.equal(accepted.status, 200);
  assert.equal(request.cookies.get("sb-test-auth-token.0")?.value, "refreshed-test-value");
  assert.equal(accepted.cookies.get("sb-test-auth-token.0")?.value, "refreshed-test-value");
  const deniedAuth = fakeAuth();
  deniedAuth.auth.signOut = async () => { throw new Error("offline"); };
  const denied = await protectAdminRequest(request, { createAuth: () => deniedAuth.auth, lookup: async () => null });
  assert.equal(denied.status, 303);
  assert.equal(denied.cookies.get("sb-test-auth-token.0")?.maxAge, 0);
  assert.match(denied.headers.get("cache-control") ?? "", /no-store/);
});
