import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { readFile } from "node:fs/promises";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import { defaultSections } from "./authoring.ts";
import { renderSourceSchema } from "./mapping.ts";

const id = "00000000-0000-4000-8000-000000000701";
const versionId = "00000000-0000-4000-8000-000000000702";
const actor = "00000000-0000-4000-8000-000000000703";
const stored = { id, slug: "publish-test", editCounter: 1, draftVersionId: versionId,
  templateId: "ivory-botanical", templateVersion: 1,
  version: { title: "Test One and Test Two", locale: "en-IN", timezone: "Asia/Kolkata", welcome: "Published welcome", closing: "With love", primaryEventKey: "primary" },
  people: [{ key: "person-1", name: "Test One", role: "partner", family: null }, { key: "person-2", name: "Test Two", role: "partner", family: null }],
  venues: [{ key: "venue", name: "DEV venue", address: "DEV address", mapUrl: null }],
  events: [{ key: "primary", title: "Wedding", start: "2030-11-10T04:30:00Z", timezone: "Asia/Kolkata", venueKey: "venue", date: "2030-11-10", time: "10:00" }],
  sections: defaultSections, admin: "PRIVATE-ACTOR", operations: "PRIVATE-NOTES", payments: "PRIVATE-PAYMENTS",
};
let draft: unknown = stored;
let source: unknown = stored;
let pointer: unknown = versionId;
let publishError: { code: string } | null = null;
const calls: { name: string; args: Record<string, unknown> }[] = [];
const entries = new Map<string, unknown>();
mock.module("server-only", { namedExports: {} });
mock.module("next/cache.js", { namedExports: { unstable_cache: (fn: (...args: string[]) => Promise<unknown>) => async (...args: string[]) => {
  const key = JSON.stringify(args);
  if (!entries.has(key)) entries.set(key, await fn(...args));
  return entries.get(key);
} } });
mock.module("@supabase/supabase-js", { namedExports: { createClient: () => ({ rpc: async (name: string, args: Record<string, unknown>) => {
  calls.push({ name, args });
  if (name === "admin_invitation_draft") return { data: draft, error: null };
  if (name === "admin_publish_invitation") return { data: { versionId, slug: stored.slug, publishedAt: "2026-10-02T12:00:00Z" }, error: publishError };
  if (name === "invitation_public_pointer") return { data: pointer, error: null };
  assert.equal(name, "invitation_published_source");
  return { data: source, error: null };
} }) } });
const { publishDraft } = await import("./drafts.ts");
const { getPublishedInvitation } = await import("./published.ts");
const { publishInvitation } = await import("../../app/admin/(protected)/invitations/actions.ts");

async function pageModule() {
  const path = new URL("../../app/invite/[slug]/page.tsx", import.meta.url);
  let code = ts.transpileModule(await readFile(path, "utf8"), { compilerOptions: { module: ts.ModuleKind.ESNext, jsx: ts.JsxEmit.ReactJSX } }).outputText;
  for (const [name, target] of [["react/jsx-runtime", import.meta.resolve("react/jsx-runtime")], ["next/navigation", import.meta.resolve("next/navigation.js")],
    ["@/lib/invitations/published", new URL("./published.ts", import.meta.url).href], ["@/lib/invitations/renderer", new URL("./renderer.ts", import.meta.url).href]]) {
    code = code.replace(`from "${name}"`, `from ${JSON.stringify(target)}`);
  }
  return import(`data:text/javascript;base64,${Buffer.from(code).toString("base64")}`);
}
const is404 = (error: unknown) => error instanceof Error && "digest" in error && error.digest === "NEXT_HTTP_ERROR_FALLBACK;404";

test("publish validates saved draft and trusted actor, reports conflicts, and denies public actions", async () => {
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://unit.example.invalid";
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "unit-public";
  process.env.SUPABASE_SECRET_KEY = "unit-secret";
  process.env.KSHANAM_ADMIN_ACTOR_ID = actor;
  process.env.KSHANAM_SURFACE = "public";
  await assert.rejects(publishDraft(id, versionId, 1), is404);
  await assert.rejects(publishInvitation(id, versionId, 1, { error: "" }, new FormData()), is404);
  assert.equal(calls.length, 0);
  process.env.KSHANAM_SURFACE = "admin";
  const result = await publishDraft(id, versionId, 1);
  assert.equal(result.versionId, versionId);
  assert.deepEqual(calls.at(-1), { name: "admin_publish_invitation", args: { actor, invitation: id,
    expected_version: versionId, expected_counter: 1, validated_source: renderSourceSchema.parse(stored) } });
  for (const invalid of [{ templateVersion: 2 }, { templateId: "unknown" }, { people: [] }, { version: { ...stored.version, welcome: "" } },
    { venues: [{ ...stored.venues[0], mapUrl: "javascript:alert(1)" }] }]) {
    draft = { ...stored, ...invalid };
    const count = calls.filter((c) => c.name === "admin_publish_invitation").length;
    await assert.rejects(publishDraft(id, versionId, 1));
    assert.equal(calls.filter((c) => c.name === "admin_publish_invitation").length, count);
  }
  draft = { ...stored, editCounter: 2 };
  publishError = { code: "PT409" };
  const form = new FormData(); form.set("actor", "browser-spoof");
  const conflict = await publishInvitation(id, versionId, 1, { error: "" }, form);
  assert.equal(conflict.type, "conflict");
  assert.equal(calls.at(-1)!.args.actor, actor);
  assert.equal(calls.at(-1)!.args.validated_source, null);
  publishError = null;
  // RPC handles duplicate requests when a new draft now exists.
  assert.equal((await publishDraft(id, versionId, 1)).versionId, versionId);
  draft = stored;
});

test("public loader and route use only published pointer, cache by version and project, fail closed, and exclude private fields", async () => {
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://unit.example.invalid";
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "unit-public";
  process.env.SUPABASE_SECRET_KEY = "unit-secret";
  process.env.KSHANAM_SURFACE = "public";
  delete process.env.KSHANAM_ADMIN_ACTOR_ID;
  calls.length = 0; entries.clear(); pointer = versionId; source = stored;
  const { default: Page, generateMetadata } = await pageModule();
  const params = Promise.resolve({ slug: stored.slug });
  const html = renderToStaticMarkup(await Page({ params }));
  assert.match(html, /Published welcome/);
  assert.match(html, /DEV venue/);
  assert.match(html, /class="ivory"/);
  assert.deepEqual((await generateMetadata({ params })).title, { absolute: "Test One and Test Two" });
  assert.equal(calls.filter((c) => c.name === "invitation_published_source").length, 1);
  source = { ...stored, version: { ...stored.version, welcome: "DRAFT LEAK" } };
  assert.match(renderToStaticMarkup(await Page({ params })), /Published welcome/);
  assert.equal(calls.filter((c) => c.name === "invitation_published_source").length, 1);
  pointer = "00000000-0000-4000-8000-000000000704";
  source = { ...stored, version: { ...stored.version, welcome: "Republished welcome" } };
  assert.match(renderToStaticMarkup(await Page({ params })), /Republished welcome/);
  assert.equal(calls.filter((c) => c.name === "invitation_published_source").length, 2);
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://other-project.example.invalid";
  await getPublishedInvitation(stored.slug);
  assert.equal(calls.filter((c) => c.name === "invitation_published_source").length, 3);
  for (const privateValue of ["PRIVATE-", id, versionId, "editCounter", "draftVersionId", "unit-secret", "admin/"]) {
    assert.ok(!html.includes(privateValue));
    assert.ok(!JSON.stringify(await getPublishedInvitation(stored.slug)).includes(privateValue));
  }
  pointer = null;
  await assert.rejects(Page({ params }), is404);
  await assert.rejects(generateMetadata({ params }), is404);
  const before = calls.length;
  assert.equal(await getPublishedInvitation("bad/slug"), null);
  assert.equal(calls.length, before);
  for (const change of [{ templateVersion: 2 }, { templateId: "unknown" }, { people: [] }]) {
    pointer = "00000000-0000-4000-8000-000000000705"; entries.clear(); source = { ...stored, ...change };
    await assert.rejects(Page({ params }), is404);
  }
  assert.ok(calls.every((c) => c.name.startsWith("invitation_")));
});
