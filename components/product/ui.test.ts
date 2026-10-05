import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { mock, test } from "node:test";
import * as React from "react";
import ts from "typescript";

const updates: unknown[] = [];
mock.module("react", { namedExports: { ...React,
  useState: (initial: unknown) => [initial, (value: unknown) => updates.push(value)],
  useActionState: () => [{ error: "" }, () => {}, false],
} });

async function component(path: string) {
  let source = await readFile(new URL(path, import.meta.url), "utf8");
  source = source.replace('import { MediaEditor } from "./media-editor";', 'const MediaEditor = () => null;');
  source = source.replace('import { StoryEditor } from "./story-editor";', 'const StoryEditor = () => null;');
  source = source.replace('import { saveInvitation, publishInvitation } from "./actions";', 'const saveInvitation = () => {}; const publishInvitation = () => {};');
  source = source.replace('import { storyDefaults } from "@/lib/invitations/story";', `import { storyDefaults } from ${JSON.stringify(new URL("../../lib/invitations/story.ts", import.meta.url).href)};`);
  let code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, jsx: ts.JsxEmit.ReactJSX } }).outputText;
  for (const [name, target] of [["react", "react"], ["react/jsx-runtime", "react/jsx-runtime"], ["next/link", "next/link.js"]]) code = code.replace(`from "${name}"`, `from ${JSON.stringify(import.meta.resolve(target))}`);
  return import(`data:text/javascript;base64,${Buffer.from(code).toString("base64")}`);
}

type Element = { type: unknown; props: { children?: unknown; [key: string]: unknown } };
function elements(node: unknown): Element[] {
  if (Array.isArray(node)) return node.flatMap(elements);
  if (!node || typeof node !== "object" || !("props" in node)) return [];
  const element = node as Element;
  return [element, ...elements(element.props.children)];
}

test("editor inline validation focuses invalid fields and preserves the publish bypass", async () => {
  const { DraftForm } = await component("../../app/admin/(protected)/invitations/draft-form.tsx");
  const form = elements(DraftForm({ initial: { sections: [] }, templateName: "Ivory Botanical", rules: [] })).find((element) => element.type === "form")!;
  assert.equal(form.props.noValidate, true);
  let focused = "", canceled = 0;
  class Field {
    disabled = false;
    name: string;
    valid: boolean;
    constructor(name: string, valid: boolean) { this.name = name; this.valid = valid; }
    checkValidity() { return this.valid; }
    scrollIntoView() {}
    focus() { focused = this.name; }
  }
  const original = { input: globalThis.HTMLInputElement, textarea: globalThis.HTMLTextAreaElement, select: globalThis.HTMLSelectElement };
  Object.assign(globalThis, { HTMLInputElement: Field, HTMLTextAreaElement: Field, HTMLSelectElement: Field });
  try {
    const onSubmit = form.props.onSubmit as (event: unknown) => void;
    const event = { currentTarget: { elements: [new Field("person1", false), new Field("person2", true)] }, nativeEvent: { submitter: { hasAttribute: () => false } }, preventDefault: () => canceled++ };
    onSubmit(event);
    assert.equal(canceled, 1);
    assert.equal(focused, "person1");
    assert.deepEqual(updates.at(-1), ["person1"]);
    event.currentTarget.elements = [new Field("person1", true)];
    onSubmit(event);
    assert.equal(canceled, 1);
    assert.deepEqual(updates.at(-1), []);
    event.nativeEvent.submitter.hasAttribute = () => true;
    event.currentTarget.elements = [new Field("person1", false)];
    onSubmit(event);
    assert.equal(canceled, 1);
  } finally { Object.assign(globalThis, { HTMLInputElement: original.input, HTMLTextAreaElement: original.textarea, HTMLSelectElement: original.select }); }
});

test("preview controls select a viewport while keeping the canvas private and labelled", async () => {
  const { PreviewShell } = await component("./preview-shell.tsx");
  const nodes = elements(PreviewShell({ id: "example" }));
  const frame = nodes.find((element) => element.type === "iframe")!;
  assert.equal(frame.props.src, "/admin/invitations/example/preview?canvas=1");
  assert.equal(frame.props.title, "Private invitation preview");
  const buttons = nodes.filter((element) => element.type === "button");
  assert.equal(buttons[0].props["aria-pressed"], true);
  assert.equal(buttons[1].props["aria-pressed"], false);
  (buttons[1].props.onClick as () => void)();
  assert.equal(updates.at(-1), "mobile");
});

test("new drafts select exact versions; saved drafts keep their pin", async () => {
  const { DraftForm } = await component("../../app/admin/(protected)/invitations/draft-form.tsx");
  const templateOptions = [{ version: 1, label: "Classic" }, { version: 2, label: "Media" }, { version: 3, label: "Story" }];
  const initial = { templateId: "ivory-botanical", templateVersion: 1, sections: [{ type: "hero", enabled: true, order: 0 }] };
  const select = elements(DraftForm({ initial, templateName: "Ivory Botanical", templateOptions, rules: [] })).find((element) => element.props.id === "template")!;
  assert.deepEqual(elements(select).filter((element) => element.type === "option").map((element) => element.props.value), ["ivory-botanical@1", "ivory-botanical@2", "ivory-botanical@3"]);
  (select.props.onChange as (event: unknown) => void)({ target: { value: "ivory-botanical@3" } });
  const update = updates.at(-1) as (old: unknown) => { templateVersion: number; story?: unknown; sections: { type: string }[] };
  const v3 = update(initial);
  assert.equal(v3.templateVersion, 3); assert.ok(v3.story); assert.ok(v3.sections.some((section) => section.type === "gallery"));
  (select.props.onChange as (event: unknown) => void)({ target: { value: "ivory-botanical@1" } });
  const v1 = (updates.at(-1) as typeof update)(v3);
  assert.equal(v1.story, undefined); assert.ok(!v1.sections.some((section) => section.type === "gallery"));
  const saved = elements(DraftForm({ initial, id: "saved", templateName: "Ivory Botanical", templateOptions, rules: [] })).find((element) => element.props.id === "template")!;
  assert.equal(elements(saved).filter((element) => element.type === "option").length, 1);
  const count = updates.length;
  (saved.props.onChange as (event: unknown) => void)({ target: { value: "ivory-botanical@3" } });
  assert.equal(updates.length, count);
});
