import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { readFile } from "node:fs/promises";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import { defaultSections } from "./authoring.ts";

mock.module("server-only", { namedExports: {} });
const { saveDraft, DraftServiceError } = await import("./drafts.ts");
const { saveInvitation } = await import("../../app/admin/(protected)/invitations/actions.ts");
const id = "00000000-0000-4000-8000-000000000601";
const actor = "00000000-0000-4000-8000-000000000602";
const input = { slug: "test-conflict", templateId: "ivory-botanical", templateVersion: 1,
  locale: "en-IN", timezone: "Asia/Kolkata", person1: "Test One", person2: "Test Two",
  family1: "", family2: "", eventTitle: "Wedding", date: "2030-11-10", time: "10:00",
  venueName: "Garden", address: "Garden address", mapUrl: "", welcome: "Welcome", closing: "With love",
  sections: defaultSections };

function form() {
  const data = new FormData();
  for (const [key, value] of Object.entries(input)) if (typeof value === "string") data.set(key, value);
  data.set("template", "ivory-botanical@1");
  data.set("editCounter", "1");
  data.set("actor", "00000000-0000-4000-8000-000000000999"); // Browser attribution is ignored.
  for (const section of input.sections) {
    data.set(`${section.type}-enabled`, "on");
    data.set(`${section.type}-order`, String(section.order));
  }
  return data;
}

test("save transport/action returns a prompt safe conflict without retries; normal and invalid saves still work", async () => {
  process.env.KSHANAM_SURFACE = "admin";
  process.env.KSHANAM_ADMIN_ACTOR_ID = actor;
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://unit.example.invalid";
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "unit-public";
  process.env.SUPABASE_SECRET_KEY = "unit-server";
  let requests = 0;
  let code = "PT409";
  let networkFailure = false;
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, options) => {
    requests++;
    assert.equal(String(url), "https://unit.example.invalid/rest/v1/rpc/admin_save_invitation_draft_http");
    assert.equal(options?.method, "POST");
    assert.equal(options?.cache, "no-store");
    const body = JSON.parse(String(options?.body));
    assert.equal(body.actor, actor);
    assert.equal(body.expected_counter, 1);
    if (networkFailure) throw new Error("PRIVATE-NETWORK-DETAIL");
    return Response.json(code ? { code, message: "PRIVATE-SQL-DETAIL" } : id, { status: code ? 409 : 200 });
  };
  try {
    for (code of ["40001", "PT409"]) {
      const before = requests;
      const start = performance.now();
      await assert.rejects(saveDraft(input, id, 1), (error) => error instanceof DraftServiceError
        && error.code === code && error.message.includes("updated elsewhere") && !error.message.includes("PRIVATE"));
      const result = await saveInvitation(id, { error: "" }, form());
      assert.equal(result.type, "conflict");
      assert.match(result.error, /Reload the latest version/);
      assert.ok(!result.error.includes("PRIVATE"));
      assert.equal(requests - before, 2); // Exactly one HTTP request per submitted save.
      assert.ok(performance.now() - start < 1000);
    }
    code = "";
    assert.equal(await saveDraft(input, id, 1), id);
    await assert.rejects(saveInvitation(id, { error: "" }, form()), (error: unknown) =>
      error instanceof Error && "digest" in error && String(error.digest).startsWith("NEXT_REDIRECT;"));
    const invalid = form();
    invalid.set("person1", "");
    const before = requests;
    const validation = await saveInvitation(id, { error: "" }, invalid);
    assert.equal(validation.type, "validation");
    assert.match(validation.error, /person1/);
    assert.equal(requests, before);
    code = "XX000";
    const server = await saveInvitation(id, { error: "" }, form());
    assert.equal(server.type, "server");
    assert.ok(!server.error.includes("PRIVATE"));
    networkFailure = true;
    const network = await saveInvitation(id, { error: "" }, form());
    assert.equal(network.type, "server");
    assert.ok(!network.error.includes("PRIVATE"));
    process.env.KSHANAM_SURFACE = "public";
    await assert.rejects(saveInvitation(id, { error: "" }, form()), (error: unknown) =>
      error instanceof Error && "digest" in error && error.digest === "NEXT_HTTP_ERROR_FALLBACK;404");
  } finally { globalThis.fetch = originalFetch; }
});

test("draft form enables controls after conflict, renders accessible recovery, and preserves stale values", async () => {
  let pending = true;
  let state = { error: "", type: "conflict" };
  let publishState = { error: "", type: "conflict" };
  let operation = "save";
  let actionReads = 0;
  mock.module("react", { namedExports: { ...React,
    useState: (initial: unknown) => [typeof initial === "string" ? operation : initial, () => {}],
    useActionState: () => [actionReads++ % 2 === 0 ? state : publishState, () => {}, pending],
  } });
  // Node strips .ts but not TSX; use the already-installed compiler for this small render check.
  const source = await readFile(new URL("../../app/admin/(protected)/invitations/draft-form.tsx", import.meta.url), "utf8");
  let compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, jsx: ts.JsxEmit.ReactJSX } }).outputText;
  for (const [name, target] of [["react", "react"], ["react/jsx-runtime", "react/jsx-runtime"], ["next/link", "next/link.js"]]) {
    compiled = compiled.replace(`from "${name}"`, `from ${JSON.stringify(import.meta.resolve(target))}`);
  }
  compiled = compiled.replace('from "./actions"', `from ${JSON.stringify(new URL("../../app/admin/(protected)/invitations/actions.ts", import.meta.url).href)}`);
  compiled = compiled.replace('import { MediaEditor } from "./media-editor";', 'const MediaEditor = () => null;');
  compiled = compiled.replace('import { StoryEditor } from "./story-editor";', 'const StoryEditor = () => null;');
  compiled = compiled.replace('from "@/lib/invitations/story"', `from ${JSON.stringify(new URL("./story.ts", import.meta.url).href)}`);
  const { DraftForm } = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString("base64")}`);
  const render = () => renderToStaticMarkup(React.createElement(DraftForm, {
    initial: input, id, draftVersionId: id, publishedVersionId: id, editCounter: 1, templateName: "Ivory Botanical", rules: [],
  }));
  const saving = render();
  assert.match(saving, /aria-busy="true"/);
  assert.match(saving, /<fieldset disabled=""/);
  assert.match(saving, /Publishing…/);
  assert.match(saving, /View live invitation/);
  pending = false;
  state = { type: "conflict", error: "This invitation was updated elsewhere. Reload the latest version before saving again." };
  const conflict = render();
  assert.match(conflict, /aria-busy="false"/);
  assert.doesNotMatch(conflict, /<fieldset disabled/);
  assert.match(conflict, /role="alert"/);
  assert.ok(conflict.includes(state.error));
  assert.ok(conflict.includes(`href="/admin/invitations/${id}"`));
  assert.match(conflict, /Reload latest/);
  assert.match(conflict, /value="Test One"/);
  assert.match(conflict, />Save draft<\/button>/);
  assert.match(conflict, />Publish saved draft<\/button>/);
  publishState = { type: "conflict", error: "Previous publish conflict" };
  state = { type: "validation", error: "Latest save validation" };
  assert.match(render(), /Latest save validation/);
  assert.doesNotMatch(render(), /Previous publish conflict/);
  operation = "publish";
  assert.match(render(), /Previous publish conflict/);
  assert.doesNotMatch(render(), /Latest save validation/);
});
