import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { defaultSections } from "./authoring.ts";
import { InvitationRenderer, InvitationConfigurationError, prepareInvitation } from "./renderer.ts";
import { IvoryBotanical } from "../../templates/ivory-botanical/v1/renderer.ts";

const id = "00000000-0000-4000-8000-000000000601";
const actor = "00000000-0000-4000-8000-000000000602";
let allowed = true;
let reads = 0;
let result: { data: unknown; error: { code: string; message?: string } | null };
const denied = new Error("NEXT_REDIRECT");
mock.module("server-only", { namedExports: {} });
mock.module("../auth/require-admin.ts", { namedExports: {
  requireAdmin: async () => { if (!allowed) throw denied; return { id: actor }; },
} });
mock.module("@supabase/supabase-js", { namedExports: {
  createClient: () => ({ rpc: async (name: string, args: unknown) => {
    reads++;
    assert.equal(name, "admin_invitation_draft");
    assert.deepEqual(args, { actor, invitation: id });
    return result;
  } }),
} });
const { getDraftPreview, DraftServiceError } = await import("./drafts.ts");

const stored = {
  id, slug: "saved-draft", editCounter: 2, templateId: "ivory-botanical", templateVersion: 1,
  customer: { name: "PRIVATE-CUSTOMER", phone: "+919876543210", email: "private@example.invalid", notes: "PRIVATE-NOTES" },
  version: { title: "Asha and Kiran", locale: "en-IN", timezone: "Asia/Kolkata", welcome: "Saved welcome", closing: "With love", primaryEventKey: "primary" },
  people: [{ key: "person-1", name: "Asha", role: "partner", family: null }, { key: "person-2", name: "Kiran", role: "partner", family: null }],
  venues: [{ key: "venue", name: "Garden", address: "Garden address", mapUrl: null }],
  events: [{ key: "primary", title: "Wedding", start: "2030-11-10T04:30:00Z", timezone: "Asia/Kolkata", venueKey: "venue", date: "2030-11-10", time: "10:00" }],
  sections: defaultSections, payments: "PRIVATE-PAYMENT", operations: "PRIVATE-OPERATIONS", admin: "PRIVATE-ADMIN",
};

test("private preview authorizes before reading, renders only saved public data, and fails closed", async () => {
  // Mock transport only; no configured project, account or network is needed.
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://unit.example.invalid";
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "unit-public";
  process.env.SUPABASE_SECRET_KEY = "unit-server";
  allowed = false;
  await assert.rejects(getDraftPreview(id), (error) => error === denied);
  assert.equal(reads, 0);
  allowed = true;
  assert.equal(await getDraftPreview("invalid-id"), null);
  assert.equal(reads, 0);
  result = { data: stored, error: null };
  const preview = (await getDraftPreview(id))!;
  assert.deepEqual(preview.template, { id: "ivory-botanical", version: 1 });
  assert.equal(prepareInvitation(preview.data, preview.template).template.Renderer, IvoryBotanical);
  const html = renderToStaticMarkup(createElement(InvitationRenderer, preview));
  assert.ok(html.includes('class="ivory"'));
  assert.ok(html.includes("Saved welcome"));
  for (const privateValue of ["PRIVATE-", stored.customer.phone, stored.customer.email, "editCounter", "saved-draft"]) {
    assert.ok(!html.includes(privateValue));
    assert.ok(!JSON.stringify(preview).includes(privateValue));
  }
  result = { data: { ...stored, version: { ...stored.version, welcome: "New saved copy" } }, error: null };
  assert.equal((await getDraftPreview(id))!.data.sharing.description, "New saved copy");
  result = { data: null, error: null };
  assert.equal(await getDraftPreview(id), null); // Missing invitation or no active draft.
  for (const change of [{ templateVersion: 2 }, { templateId: "unknown" }, { people: [] }]) {
    result = { data: { ...stored, ...change }, error: null };
    await assert.rejects(getDraftPreview(id));
  }
  result = { data: { ...stored, events: [{ ...stored.events[0], start: "invalid" }] }, error: null };
  await assert.rejects(getDraftPreview(id), InvitationConfigurationError);
  result = { data: null, error: { code: "42501", message: "private database detail" } };
  await assert.rejects(getDraftPreview(id), (error) => error instanceof DraftServiceError && error.message === "Admin access is required.");
});
