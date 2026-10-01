import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { defaultSections, validateDraft } from "./authoring.ts";
import { draftToForm } from "./mapping.ts";
import { InvitationRenderer, InvitationConfigurationError, prepareInvitation } from "./renderer.ts";
import { IvoryBotanical } from "../../templates/ivory-botanical/v1/renderer.ts";

const id = "00000000-0000-4000-8000-000000000601";
const actor = "00000000-0000-4000-8000-000000000602";
let reads = 0;
let result: { data: unknown; error: { code: string; message?: string } | null };
mock.module("server-only", { namedExports: {} });
mock.module("@supabase/supabase-js", { namedExports: {
  createClient: () => ({ rpc: async (name: string, args: unknown) => {
    reads++;
    if (name === "admin_invitation_draft") assert.deepEqual(args, { actor, invitation: id });
    else if (name === "admin_invitation_list") assert.deepEqual(args, { actor, page: 0 });
    else {
      assert.equal(name, "admin_save_invitation_draft");
      assert.deepEqual(args, { actor, invitation: id, expected_counter: 2, payload: validateDraft(draftToForm(stored).input) });
    }
    return result;
  } }),
} });
const { getDraft, getDraftPreview, listDrafts, saveDraft, DraftServiceError } = await import("./drafts.ts");

const stored = {
  id, slug: "saved-draft", editCounter: 2, templateId: "ivory-botanical", templateVersion: 1,
  customer: { name: "PRIVATE-CUSTOMER", phone: "+919876543210", email: "private@example.invalid", notes: "PRIVATE-NOTES" },
  version: { title: "Asha and Kiran", locale: "en-IN", timezone: "Asia/Kolkata", welcome: "Saved welcome", closing: "With love", primaryEventKey: "primary" },
  people: [{ key: "person-1", name: "Asha", role: "partner", family: null }, { key: "person-2", name: "Kiran", role: "partner", family: null }],
  venues: [{ key: "venue", name: "Garden", address: "Garden address", mapUrl: "https://maps.google.com/?q=Garden" }],
  events: [{ key: "primary", title: "Wedding", start: "2030-11-10T04:30:00Z", timezone: "Asia/Kolkata", venueKey: "venue", date: "2030-11-10", time: "10:00" }],
  sections: defaultSections, payments: "PRIVATE-PAYMENT", operations: "PRIVATE-OPERATIONS", admin: "PRIVATE-ADMIN",
};

test("draft operations require admin surface; preview renders only saved public data and fails closed", async () => {
  // Mock transport only; no configured project, account or network is needed.
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://unit.example.invalid";
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "unit-public";
  process.env.SUPABASE_SECRET_KEY = "unit-server";
  process.env.KSHANAM_ADMIN_ACTOR_ID = actor;
  process.env.KSHANAM_SURFACE = "public";
  for (const operation of [() => listDrafts(), () => getDraft(id), () => getDraftPreview(id), () => saveDraft({}, null, null)]) {
    await assert.rejects(operation(), (error: unknown) => error instanceof Error && "digest" in error && error.digest === "NEXT_HTTP_ERROR_FALLBACK;404");
  }
  assert.equal(reads, 0);
  process.env.KSHANAM_SURFACE = "admin";
  delete process.env.KSHANAM_ADMIN_ACTOR_ID;
  await assert.rejects(getDraftPreview(id), DraftServiceError);
  assert.equal(reads, 0);
  process.env.KSHANAM_ADMIN_ACTOR_ID = actor;
  result = { data: [], error: null };
  assert.deepEqual(await listDrafts(), []);
  const listing = { id, slug: stored.slug, title: stored.version.title, lifecycle_state: "draft",
    updated_at: "2030-01-01T00:00:00Z", draft_version_id: id, published_version_id: null,
    template_id: "ivory-botanical", template_version: 1 };
  result = { data: [listing], error: null };
  assert.deepEqual(await listDrafts(), [listing]);
  result = { data: id, error: null };
  assert.equal(await saveDraft(draftToForm(stored).input, id, 2), id);
  result = { data: null, error: { code: "40001" } };
  await assert.rejects(saveDraft(draftToForm(stored).input, id, 2), /changed in another session/);
  reads = 0;
  assert.equal(await getDraftPreview("invalid-id"), null);
  assert.equal(reads, 0);
  result = { data: stored, error: null };
  const preview = (await getDraftPreview(id))!;
  const withoutCustomer = { ...stored, customer: undefined };
  result = { data: withoutCustomer, error: null };
  assert.deepEqual(await getDraftPreview(id), preview);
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
